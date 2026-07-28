from rest_framework import permissions


class IsStaffOrReadOnly(permissions.BasePermission):
    """
    Allow anyone authenticated to VIEW (GET),
    but only staff (librarians) can CREATE/UPDATE/DELETE.

    Used by the member and borrow-record endpoints.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated
        return request.user and request.user.is_authenticated and request.user.is_staff


class IsContributorOrReadOnly(permissions.BasePermission):
    """
    Allow anyone authenticated to VIEW (GET),
    but staff (librarians) AND members of the 'authors' group can
    CREATE/UPDATE/DELETE.

    Used by the author, category and book endpoints so contributors can
    catalogue their own titles without being given full staff access.
    """
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return request.user and request.user.is_authenticated

        if not (request.user and request.user.is_authenticated):
            return False

        return (
            request.user.is_staff
            or request.user.groups.filter(name='authors').exists()
        )