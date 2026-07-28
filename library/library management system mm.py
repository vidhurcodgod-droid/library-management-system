from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import (
    AuthorViewSet, CategoryViewSet, BookViewSet,
    MemberViewSet, BorrowRecordViewSet, RegisterView
)

router = DefaultRouter()
router.register(r'authors', AuthorViewSet)
router.register(r'categories', CategoryViewSet)
router.register(r'books', BookViewSet)
router.register(r'members', MemberViewSet)
router.register(r'borrow-records', BorrowRecordViewSet)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
] + router.urls