from django.contrib import admin
from .models import Author, Category, Book, Member, BorrowRecord


@admin.register(Author)
class AuthorAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')
    search_fields = ('name',)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')
    search_fields = ('name',)


@admin.register(Book)
class BookAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'author', 'category', 'total_copies', 'available_copies')
    list_filter = ('category', 'author')
    search_fields = ('title', 'isbn')


@admin.register(Member)
class MemberAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'phone', 'joined_on')
    search_fields = ('user__username', 'phone')


@admin.register(BorrowRecord)
class BorrowRecordAdmin(admin.ModelAdmin):
    list_display = ('id', 'book', 'member', 'borrowed_on', 'due_date', 'returned_on', 'status')
    list_filter = ('status',)
    search_fields = ('book__title', 'member__user__username')