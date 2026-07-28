# Marginalia — library frontend

React (Vite) console for the Django library API. The design is the Marginalia
direction, transcribed from the Claude Design export.

## Run it

```bash
cd library-frontend
npm install
cp .env.example .env        # point VITE_API_BASE at your Django server
npm run dev                 # http://localhost:5174
```

Your Django `CORS_ALLOWED_ORIGINS` already includes 5174, so nothing to change
there. Keep the backend on `python manage.py runserver`.

If you are dropping these into the folder you already have, copy `src/` and
`index.html` over, then `npm install axios` — everything else you have.

## The two things to check against your backend

**1. `src/api/library.js` → `ROUTES`.** Every URL the app calls lives in that
one object. If your router basenames differ (`borrowrecords` instead of
`borrow-records`, say), fix them there and nowhere else.

**2. The return action.** `returnRecord()` tries `POST /borrow-records/<id>/return_book/`,
then `/return/`, then falls back to `PATCH` with today's date. Once you know
which one your `@action` uses, delete the other two lines — the fallbacks cost
a wasted round trip each.

## How roles work

The design has three: reader, author, librarian. The app resolves them without
a new endpoint — after login it calls `GET /api/members/`. A `200` means the
user passed `IsStaffOrReadOnly`, so they are a librarian; a `403` means they
are not, and the email pattern decides reader vs author.

If you would rather be explicit, add a claim in `settings.py`:

```python
# library/serializers.py
class MyTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['is_staff'] = user.is_staff
        return token
```

then read it in `AuthContext.jsx` via the existing `decodeToken()` helper and
drop the probe.

Permissions map (`src/lib/roles.js`):

| | reader | author | librarian |
|---|---|---|---|
| Browse catalog, borrow | yes | yes | yes |
| `+ New book` | — | yes | yes |
| Members tab | — | — | yes |
| Return a record | — | — | yes |
| Export CSV | — | — | yes |

## What comes from the API

Nothing on screen is hardcoded except the landing page copy. Stats are derived
in `LibraryContext.jsx`: titles from `/books/`, on-loan from records with no
return date, overdue from `due_date < today`, circulation percent from
`total_copies` vs `available_copies`, and the 12-week chart from bucketing
`borrow_date`. Field names are read through `pick()` in `src/lib/format.js`, so
`author_name`, `author.name` and `author` all resolve.

## Preview

`preview/build_preview.py` bundles the real component files with mock data into
a single HTML page — useful for showing the UI without the backend running:

```bash
python3 preview/build_preview.py preview/preview.html
```

---

# Round 2: sign-up, borrow desk, author rights, user card

## What's new in the UI

- **Sign in / Sign up tabs** on the gate. Sign-up posts to `/api/register/`, then
  logs you straight in. It asks for username, email, password, confirm, and an
  account type (Reader or Author).
- **Borrow screen** (nav item 03). Pick a title, pick a due date, issue the loan.
  Readers borrow for themselves; librarians choose which member gets the copy.
  Pressing *Borrow* on a catalog card sends a librarian here with the title
  already loaded, and borrows immediately for a reader.
- **Category button** in the header for authors and librarians.
- **User card** — hover the avatar. Shows the account, its email, the role, a
  tick-list of exactly what that role can do, and a *Switch to* list of accounts
  used on this browser. Clicking one signs out and reopens the login with that
  name filled in.

## Three backend things to check

**1. Your permission class blocks authors.**
`IsStaffOrReadOnly` allows writes only when `user.is_staff`. An author is not
staff, so `POST /api/books/` and `POST /api/categories/` return 403 — the UI
offers the buttons, the server refuses them. To make author rights real, add a
group and swap the permission:

```python
# library/permissions.py
class IsContributorOrReadOnly(permissions.BasePermission):
    def has_permission(self, request, view):
        if request.method in permissions.SAFE_METHODS:
            return True
        if not request.user.is_authenticated:
            return False
        return request.user.is_staff or request.user.groups.filter(name='authors').exists()
```

Then use `IsContributorOrReadOnly` on `BookViewSet` and `CategoryViewSet`, keep
`IsStaffOrReadOnly` on `MemberViewSet` and `BorrowRecordViewSet`, and put
author accounts in an `authors` group.

**2. A reader borrowing for themself sends no member id.**
The frontend can't know a reader's member id — `/api/members/` is staff-only. So
it posts `{book, due_date}` and lets the server work out who. If your viewset
requires `member`, add this:

```python
# library/views.py — BorrowRecordViewSet
def perform_create(self, serializer):
    member = serializer.validated_data.get('member')
    if member is None:
        member = Member.objects.get(user=self.request.user)
    serializer.save(member=member)
```

If it 400s with `member: This field is required.`, that's this.

**3. Sign-up field names.**
The request sends `username`, `email`, `password`, plus `password2` and
`re_password` in case your serializer wants a confirm field. DRF drops keys the
serializer doesn't declare, so extras are harmless. Whatever your serializer
rejects comes back verbatim in the modal, so the error tells you what to change.

## Where the role actually lives

The role is decided in this order: staff (from the `/api/members/` probe) beats
the choice made at sign-up, which beats the email pattern. The sign-up choice is
kept in `localStorage`, so it controls **what the UI offers, not what the server
allows** — that stays with Django. Fix 1 above is what makes it real.

---

# Round 3: notifications, scoped records, settings

## Notifications (the bell)

The feed is derived, not stored. Every loan the account can see becomes an
entry — **borrowed**, **returned**, or **overdue** — and books or categories you
add are logged locally and appear too. Opening the panel marks everything seen;
the red dot counts entries newer than that mark.

Two sources, because the API has no activity endpoint:

- loans, returns, due dates → `/api/borrow-records/`, always live
- "you added X" → `localStorage`, per account (`src/lib/activity.js`)

So the added-by-you list is per browser. If you want it server-side, add a
`created_by` FK on `Book` and set it in `perform_create`, then read it instead.

## Who sees which records

| Role | Sees on Borrow records |
|---|---|
| Librarian | every loan at the desk |
| Author | loans against titles they added, plus their own borrowing |
| Reader | their own borrowing only |

**This is a UI filter, and a UI filter is not privacy.** The reader's browser
still receives every record the API returns; it just doesn't draw them. Anyone
opening the network tab sees the lot. Filter the queryset server-side to make it
real:

```python
# library/views.py — BorrowRecordViewSet
def get_queryset(self):
    qs = BorrowRecord.objects.select_related('book', 'member')
    user = self.request.user
    if user.is_staff:
        return qs
    if user.groups.filter(name='authors').exists():
        return qs.filter(Q(book__created_by=user) | Q(member__user=user))
    return qs.filter(member__user=user)
```

Once that's in, the frontend filter becomes a harmless second layer.

## Adding a category from the book form

The category dropdown ends with **+ New category…**. Picking it opens a name
field; on save the category is `POST`ed first, then the book is filed under the
id that comes back. If the category call fails the book is not created, so you
never end up with a half-saved record. The standalone Category button in the
header still exists for adding shelves on their own.

## Settings

Reached from the rail's Settings button or the user card. Two halves:

- **Profile** — avatar, username, email, role, what the role can do, and counts
  (borrowed all-time, out now, titles added)
- **History** — every loan this account has taken with its dates and status,
  and below it everything the account has added, books and shelves together

Nothing here is editable yet. Changing a password or email needs endpoints your
API doesn't have — say the word and I'll wire them once they exist.

---

# Round 4: docs screen, and shelves live in the book form

## Help & docs

The rail's Help button is now a screen. Four filterable topics:

- **Getting around** — what each of the five screens does and touches
- **Roles** — a reader/author/librarian matrix, and where the role is decided
- **API** — every call the console makes, with its base URL and a live panel
  showing what actually loaded this session
- **When it breaks** — the six errors you are most likely to hit, each with the
  fix (403 on write, missing member id, the return action name, blank cards,
  401 loops, CORS)

The API section reads `ROUTES` and `API_BASE` directly, so it can't drift from
the code — change an endpoint and the docs change with it.

## Category creation moved fully into the book form

The standalone Category button is gone from the header, along with
`CategoryForm.jsx`. Adding a shelf now happens only where you'd notice you need
one: the category dropdown in **+ New book** ends with **+ New category…**.
Picking it opens a name field inline; the shelf is created first, then the book
is filed under the id that comes back. A failed shelf aborts the book, so you
never get an orphan.

If you ever want the header button back, it was a five-line component — say so
and I'll restore it.

---

# Round 5: matched to the real backend

Corrected after reading models.py, views.py, serializers.py and urls.py.

## The bug this fixed

Role detection asked for `/api/members/` and read the status code: 200
meant librarian. But `MemberViewSet` uses `IsAuthenticated` and filters the
queryset, so **every** authenticated user got a 200 — everyone was a
librarian, and readers saw the Members tab and Return buttons.

It now calls `/api/me/`, which was already in urls.py. That returns
`is_staff` and `member_id`, and with backend patch 2 a `role` string too.
Order of authority: `role` → `is_staff` → sign-up choice → email pattern.

## Everything else that changed

| Was | Now | Because |
|---|---|---|
| Probed `/members/` for staff | `GET /me/` | see above |
| Tried `/books/<id>/borrow/` first | `POST /borrow-records/` only | no such action; that was a wasted 404 every borrow |
| Return tried 3 URLs | `POST /borrow-records/<id>/return_book/` | that is the action's real name |
| Member `joined` read `membership_date` | reads `joined_on` | real field name |
| Borrow could omit member and due date | always sends both | `create()` requires both, and `due_date` is NOT NULL |

`member` now comes from `member_id` on `/api/me/`, which is what makes a
reader able to borrow for themself — `/api/members/` only ever shows a
non-staff user their own row, so it can't be searched for an id.

## Still needs the backend patches

See `backend_patches.md`. Patch 1 lets authors write to the catalogue
(right now `IsStaffOrReadOnly` gives them a 403), patch 2 makes the role
server-authoritative, patch 3 is optional and gives authors a real view of
loans on their titles.
