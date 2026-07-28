from rest_framework import viewsets, generics, filters, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated, AllowAny
from django_filters.rest_framework import DjangoFilterBackend
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta

from django.core.exceptions import ValidationError

from .models import Author, Category, Book, Member, BorrowRecord
from .serializers import (
    AuthorSerializer,
    CategorySerializer,
    BookSerializer,
    MemberSerializer,
    BorrowRecordSerializer,
    RegisterSerializer,
)
from .permissions import IsStaffOrReadOnly, IsContributorOrReadOnly


class AuthorViewSet(viewsets.ModelViewSet):
    queryset = Author.objects.all()
    serializer_class = AuthorSerializer
    permission_classes = [IsContributorOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsContributorOrReadOnly]
    filter_backends = [filters.SearchFilter]
    search_fields = ['name']


class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer
    permission_classes = [IsContributorOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_fields = ['category', 'author']
    search_fields = ['title', 'isbn', 'author__name']


class MemberViewSet(viewsets.ModelViewSet):
    queryset = Member.objects.all()
    serializer_class = MemberSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return Member.objects.all()
        return Member.objects.filter(user=user)


class BorrowRecordViewSet(viewsets.ModelViewSet):
    queryset = BorrowRecord.objects.all()
    serializer_class = BorrowRecordSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['status', 'book', 'member']

    def get_queryset(self):
        user = self.request.user
        if user.is_staff:
            return BorrowRecord.objects.all()
        return BorrowRecord.objects.filter(member__user=user)

    def create(self, request, *args, **kwargs):
        book_id = request.data.get('book')
        member_id = request.data.get('member')
        due_date = request.data.get('due_date')

        # due_date is NOT NULL on the model. Without this a missing value
        # reaches the database and raises a 500 instead of being handled.
        if not due_date:
            due_date = (timezone.now().date() + timedelta(days=14)).isoformat()

        try:
            book = Book.objects.get(id=book_id)
        except Book.DoesNotExist:
            return Response({'error': 'Book not found'}, status=status.HTTP_404_NOT_FOUND)

        if book.available_copies < 1:
            return Response({'error': 'No available copies of this book'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            member = Member.objects.get(id=member_id)
        except Member.DoesNotExist:
            return Response({'error': 'Member not found'}, status=status.HTTP_404_NOT_FOUND)

        # A reader may only borrow for themself; staff may issue to anyone.
        if not request.user.is_staff and member.user_id != request.user.id:
            return Response(
                {'error': 'You can only borrow on your own account'},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            borrow_record = BorrowRecord.objects.create(
                book=book,
                member=member,
                due_date=due_date,
                status='borrowed'
            )
        except (ValueError, ValidationError) as exc:
            return Response(
                {'error': f'Invalid due_date: {exc}'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        book.available_copies -= 1
        book.save()

        serializer = self.get_serializer(borrow_record)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def return_book(self, request, pk=None):
        borrow_record = self.get_object()

        if borrow_record.status == 'returned':
            return Response({'error': 'This book was already returned'}, status=status.HTTP_400_BAD_REQUEST)

        borrow_record.status = 'returned'
        borrow_record.returned_on = timezone.now()
        borrow_record.save()

        book = borrow_record.book
        book.available_copies += 1
        book.save()

        serializer = self.get_serializer(borrow_record)
        return Response(serializer.data, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class MeView(APIView):
    """
    Who is signed in. The frontend reads role and member_id from here:
    role decides what the console offers, member_id is what lets a reader
    borrow for themself.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        member = Member.objects.filter(user=user).first()

        if user.is_staff:
            role = 'librarian'
        elif user.groups.filter(name='authors').exists():
            role = 'author'
        else:
            role = 'reader'

        return Response({
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'is_staff': user.is_staff,
            'role': role,
            'member_id': member.id if member else None,
        })