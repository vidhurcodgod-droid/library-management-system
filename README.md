# Marginalia — Library Management System

A full-stack library system: Django REST Framework and MySQL on the back,
React on the front, JWT auth, three roles, and a two-step return workflow.

**[Live demo →](https://vidhurcodgod-droid.github.io/library-management-system/)**

Sign in with any email address and any password of 6+ characters. The email
decides which role you get:

| Try this | You get |
|---|---|
| `you@lib.marginalia.org` | Librarian — everything unlocked |
| `you@authors.com` | Author — can add books and confirm returns |
| `you@gmail.com` | Reader — browse and borrow only |

The demo runs on sample data in the browser so it needs no server. The
Django backend in this repository is the real implementation; setup for
running it locally is below.

---

## Stack

| Layer | Built with |
|---|---|
| Backend | Django 6, Django REST Framework, SimpleJWT, django-filter |
| Database | MySQL 9 (utf8mb4) |
| Frontend | React 18, Vite, Axios |
| Catalogue | 300 titles imported from the Kaggle *7k Books with Metadata* dataset |

---

## What it does

### Roles decided by the server

`/api/me/` returns the role. Librarians are Django staff, authors belong to
an `authors` group, everyone else is a reader. The console only offers what
the role allows — and Django enforces the same rules independently, so the
UI is a convenience rather than the security boundary.

| | Reader | Author | Librarian |
|---|---|---|---|
| Browse, search, borrow | yes | yes | yes |
| See own loans | yes | yes | yes |
| See loans on their titles | — | yes | yes |
| See every loan | — | — | yes |
| Add books and categories | — | yes | yes |
| Confirm returns | — | yes | yes |
| Members, CSV export | — | — | yes |

### Two-step returns

A return is a handshake, not a button. The borrower requests it; a
librarian or author confirms it at the desk. The copy only goes back on the
shelf on confirmation, so the availability count never drifts because
someone pressed a button at home. A librarian can also decline, which
returns the record to *borrowed* and keeps it counting towards overdue.

### Derived notifications

Borrowed, returned, overdue and pending-return entries are computed from
live records rather than stored, so they survive a refresh and can never
disagree with the database.

### Other

- Search across title, ISBN and author name, debounced, server-side
- Catalogue filters by shelf and availability
- Light and dark themes
- Borrow desk with due-date presets
- Settings with profile, permissions and full borrowing history

---

## Layout

```
.
├── config/                  Django project — settings, urls, wsgi
├── library/                 The app
│   ├── models.py            Author, Category, Book, Member, BorrowRecord
│   ├── views.py             Viewsets, borrow/return actions, MeView
│   ├── permissions.py       IsStaffOrReadOnly, IsContributorOrReadOnly
│   └── management/commands/
│       ├── seed_library.py  Demo members and loans
│       └── import_books.py  CSV importer (works on any database)
├── frontend/                React console (Vite)
│   ├── src/
│   └── preview/             Standalone demo build
├── docs/                    What GitHub Pages serves
└── requirements.txt
```

---

## Running it locally

### 1. Backend

```bash
python -m venv env
env\Scripts\activate            # macOS/Linux: source env/bin/activate
pip install -r requirements.txt
```

Create a `.env` file next to `manage.py`:

```
SECRET_KEY=any-long-random-string
DEBUG=True
DB_NAME=library_db
DB_USER=root
DB_PASSWORD=your-mysql-password
DB_HOST=127.0.0.1
DB_PORT=3306
```

Create the database — `utf8mb4` matters, the catalogue has accented and
non-Latin titles:

```sql
CREATE DATABASE library_db CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
```

```bash
python manage.py migrate
python manage.py createsuperuser
python manage.py shell -c "from django.contrib.auth.models import Group; Group.objects.get_or_create(name='authors')"
python manage.py runserver
```

A superuser needs a Member row before it can borrow:

```bash
python manage.py shell -c "from django.contrib.auth.models import User; from library.models import Member; Member.objects.get_or_create(user=User.objects.get(username='YOUR_NAME'))"
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Opens on `http://localhost:5174`, which is already in the backend's CORS list.

### 3. Data

Books, from the Kaggle CSV:

```bash
python manage.py import_books books.csv --limit 300
```

Members and loans across every status:

```bash
python manage.py seed_library --members 20 --loans 60
```

Demo accounts all use the password `library123`.

---

## API

| Method | Path | Notes |
|---|---|---|
| POST | `/api/token/` | username + password, returns a JWT pair |
| POST | `/api/token/refresh/` | |
| POST | `/api/register/` | creates a User and its Member |
| GET | `/api/me/` | role, is_staff, member_id |
| GET/POST | `/api/books/` | `?search=` on title, ISBN, author name |
| GET/POST | `/api/authors/` | |
| GET/POST | `/api/categories/` | |
| GET | `/api/members/` | non-staff see only themselves |
| GET/POST | `/api/borrow-records/` | scoped by role in `get_queryset` |
| POST | `/api/borrow-records/<id>/request_return/` | borrower asks |
| POST | `/api/borrow-records/<id>/return_book/` | staff or author confirms |
| POST | `/api/borrow-records/<id>/decline_return/` | staff or author rejects |

Writes to books, authors and categories require staff or membership of the
`authors` group. Everything else requires authentication.

---

## Design notes

**Record scoping lives in the queryset.** `BorrowRecordViewSet.get_queryset`
filters by role, so a reader's browser never receives other people's loans.
The frontend filters too, but that is a second layer, not the boundary.

**Copies move on confirmation only.** `available_copies` is decremented when
a loan is created and incremented when a return is confirmed — never on
request. That single rule is what keeps the shelf count honest.

**Secrets stay out of the repository.** `settings.py` reads everything
sensitive from the environment, and `.env` is gitignored.

---

## Credits

Catalogue data from the
[7k Books with Metadata](https://www.kaggle.com/datasets/dylanjcastillo/7k-books-with-metadata)
dataset on Kaggle.
