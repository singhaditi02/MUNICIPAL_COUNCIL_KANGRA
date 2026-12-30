import os, re, secrets, shutil, sqlite3, sys, textwrap
from datetime import date, datetime
from functools import wraps
from getpass import getpass
from pathlib import Path
from flask import (Flask, abort, g, jsonify, redirect, render_template, request,
                   send_from_directory, session, url_for)
from werkzeug.security import check_password_hash, generate_password_hash

BASE = Path(__file__).parent
SITE = BASE / "site"
DB = BASE / "database.db"
STATUSES = ["New", "In progress", "Resolved"]
TYPES = ["Sanitation", "Water", "Street light", "Road"]
NOTICE_TITLE_MAX = 150
NOTICE_BODY_MAX = 5000
MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

key_file = BASE / "secret.key"
if not key_file.exists():
    key_file.write_text(secrets.token_hex(32))

app = Flask(__name__)
app.secret_key = key_file.read_text()
app.config.update(MAX_CONTENT_LENGTH=5 * 1024 * 1024, SESSION_COOKIE_SAMESITE="Lax")

@app.after_request
def security_headers(res):
    res.headers.setdefault("X-Content-Type-Options", "nosniff")
    res.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    res.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
    res.headers.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=()")
    return res

# ---------- database ----------
def connect():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    return con

def db():
    if "db" not in g:
        g.db = connect()
    return g.db

@app.teardown_appcontext
def close_db(_):
    if "db" in g:
        g.db.close()

with connect() as con:
    con.executescript((BASE / "schema.sql").read_text())

def notice_rows():
    return db().execute(
        "SELECT * FROM notices ORDER BY pinned DESC, notice_date DESC, id DESC"
    ).fetchall()

def notice_cards(rows):
    cards = []
    for row in rows:
        year, month, day = row["notice_date"].split("-")
        month_name = MONTHS[int(month) - 1]
        cards.append({
            "id": row["id"],
            "title_en": row["title_en"],
            "title_hi": row["title_hi"],
            "body_en": row["body_en"],
            "body_hi": row["body_hi"],
            "excerpt_en": textwrap.shorten(row["body_en"], width=165, placeholder="…"),
            "excerpt_hi": textwrap.shorten(row["body_hi"], width=165, placeholder="…") if row["body_hi"] else "",
            "iso": row["notice_date"],
            "day": str(int(day)),
            "month": month_name,
            "year": year,
            "pretty": f"{int(day)} {month_name} {year}",
            "pinned": bool(row["pinned"]),
            "updated_at": row["updated_at"],
        })
    return cards

def read_notice_form(form):
    values = {
        "title_en": (form.get("title_en") or "").strip(),
        "title_hi": (form.get("title_hi") or "").strip(),
        "body_en": (form.get("body_en") or "").strip(),
        "body_hi": (form.get("body_hi") or "").strip(),
        "notice_date": (form.get("notice_date") or "").strip(),
        "pinned": bool(form.get("pinned")),
    }
    errors = []
    if not values["title_en"] or len(values["title_en"]) > NOTICE_TITLE_MAX:
        errors.append(f"Title in English is required and can be up to {NOTICE_TITLE_MAX} characters.")
    if len(values["title_hi"]) > NOTICE_TITLE_MAX:
        errors.append(f"Title in Hindi can be up to {NOTICE_TITLE_MAX} characters.")
    if not values["body_en"] or len(values["body_en"]) > NOTICE_BODY_MAX:
        errors.append(f"Notice text in English is required and can be up to {NOTICE_BODY_MAX} characters.")
    if len(values["body_hi"]) > NOTICE_BODY_MAX:
        errors.append(f"Notice text in Hindi can be up to {NOTICE_BODY_MAX} characters.")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", values["notice_date"]):
        errors.append("Date is required in YYYY-MM-DD format.")
    else:
        try:
            datetime.strptime(values["notice_date"], "%Y-%m-%d")
        except ValueError:
            errors.append("Enter a valid date.")
    return values, errors

def notice_form_values(row):
    return {
        "title_en": row["title_en"],
        "title_hi": row["title_hi"],
        "body_en": row["body_en"],
        "body_hi": row["body_hi"],
        "notice_date": row["notice_date"],
        "pinned": bool(row["pinned"]),
    }

# ---------- security ----------
def token():
    if "csrf" not in session:
        session["csrf"] = secrets.token_hex(16)
    return session["csrf"]

app.jinja_env.globals["csrf"] = token

def check_csrf():
    sent = request.headers.get("X-CSRFToken") or request.form.get("csrf", "")
    if not secrets.compare_digest(sent.encode(), token().encode()):
        abort(403)

def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user" not in session:
            if request.method == "POST":
                abort(401)
            return redirect(url_for("login"))
        if request.method == "POST":
            check_csrf()
        return view(*args, **kwargs)
    return wrapped

# ---------- login ----------
@app.route("/login", methods=["GET", "POST"])
def login():
    error = None
    if request.method == "POST":
        check_csrf()
        row = db().execute("SELECT * FROM users WHERE user_id = ?",
                           (request.form.get("user_id", ""),)).fetchone()
        if row and check_password_hash(row["password_hash"], request.form.get("password", "")):
            session.clear()
            session["user"] = row["user_id"]
            return redirect(url_for("panel"))
        error = "Wrong user ID or password."
    return render_template("login.html", error=error)

@app.route("/logout", methods=["POST"])
@login_required
def logout():
    session.clear()
    return redirect("/")

# ---------- admin ----------
@app.route("/panel/")
@login_required
def panel():
    res = app.make_response(render_template("admin.html"))
    res.set_cookie("csrftoken", token(), samesite="Lax")
    return res

@app.route("/panel/source/")
@login_required
def panel_source():
    return send_from_directory(SITE, "index.html", mimetype="text/html")

@app.route("/panel/save/", methods=["POST"])
@login_required
def save():
    html = request.get_data(as_text=True)
    if not html.startswith("<!DOCTYPE html>") or "</html>" not in html:
        abort(400)
    shutil.copy(SITE / "index.html", BASE / "index.backup.html")
    (SITE / "index.html").write_text(html, encoding="utf-8")
    return jsonify(ok=True)

@app.route("/panel/upload/", methods=["POST"])
@login_required
def upload():
    image = request.files.get("image")
    ext = os.path.splitext(image.filename)[1].lower() if image else ""
    if ext not in (".jpg", ".jpeg", ".png", ".webp"):
        abort(400)
    name = secrets.token_hex(8) + ext
    image.save(SITE / "images" / name)
    return jsonify(name=name)

@app.route("/admin/")
@login_required
def complaints():
    rows = db().execute("SELECT * FROM complaints ORDER BY id DESC").fetchall()
    return render_template("complaints.html", rows=rows, statuses=STATUSES)

@app.route("/admin/<int:cid>/status", methods=["POST"])
@login_required
def set_status(cid):
    status = request.form.get("status")
    if status not in STATUSES:
        abort(400)
    db().execute("UPDATE complaints SET status = ? WHERE id = ?", (status, cid))
    db().commit()
    return redirect(url_for("complaints"))

@app.route("/admin/notices/")
@login_required
def admin_notices():
    rows = notice_cards(notice_rows())
    return render_template("admin_notices.html", rows=rows,
                           saved=request.args.get("saved"), deleted=request.args.get("deleted"))

@app.route("/admin/notices/new", methods=["GET", "POST"])
@login_required
def new_notice():
    values = {"title_en": "", "title_hi": "", "body_en": "", "body_hi": "",
              "notice_date": date.today().isoformat(), "pinned": False}
    errors = []
    if request.method == "POST":
        values, errors = read_notice_form(request.form)
        if not errors:
            db().execute(
                "INSERT INTO notices (title_en, title_hi, body_en, body_hi, notice_date, pinned) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                (values["title_en"], values["title_hi"], values["body_en"], values["body_hi"],
                 values["notice_date"], int(values["pinned"])))
            db().commit()
            return redirect(url_for("admin_notices", saved=1))
    return render_template("notice_form.html", notice=None, values=values, errors=errors), (400 if errors else 200)

@app.route("/admin/notices/<int:nid>/edit")
@login_required
def edit_notice(nid):
    row = db().execute("SELECT * FROM notices WHERE id = ?", (nid,)).fetchone()
    if not row:
        abort(404)
    return render_template("notice_form.html", notice=row, values=notice_form_values(row), errors=[])

@app.route("/admin/notices/<int:nid>/save", methods=["POST"])
@login_required
def update_notice(nid):
    row = db().execute("SELECT * FROM notices WHERE id = ?", (nid,)).fetchone()
    if not row:
        abort(404)
    values, errors = read_notice_form(request.form)
    if not errors:
        db().execute(
            "UPDATE notices SET title_en = ?, title_hi = ?, body_en = ?, body_hi = ?, notice_date = ?, "
            "pinned = ?, updated_at = datetime('now','localtime') WHERE id = ?",
            (values["title_en"], values["title_hi"], values["body_en"], values["body_hi"],
             values["notice_date"], int(values["pinned"]), nid))
        db().commit()
        return redirect(url_for("admin_notices", saved=1))
    return render_template("notice_form.html", notice=row, values=values, errors=errors), 400

@app.route("/admin/notices/<int:nid>/delete", methods=["POST"])
@login_required
def delete_notice(nid):
    db().execute("DELETE FROM notices WHERE id = ?", (nid,))
    db().commit()
    return redirect(url_for("admin_notices", deleted=1))

# ---------- public ----------
@app.route("/api/complaint", methods=["POST"])
def add_complaint():
    d = request.get_json(silent=True) or {}
    name, mobile, ward, kind, details = (str(d.get(k, "")).strip()
                                         for k in ("name", "mobile", "ward", "type", "details"))
    if not (0 < len(name) <= 100 and re.fullmatch(r"[0-9]{10}", mobile)
            and re.fullmatch(r"[1-9][0-9]{0,2}", ward) and kind in TYPES
            and 0 < len(details) <= 2000):
        abort(400)
    cur = db().execute("INSERT INTO complaints (name, mobile, ward, type, details) VALUES (?,?,?,?,?)",
                       (name, mobile, int(ward), kind, details))
    db().commit()
    return jsonify(id=cur.lastrowid)

@app.route("/notices.html")
def notices():
    return render_template("notices.html", notices=notice_cards(notice_rows()))

@app.route("/notices")
@app.route("/notices/")
def notices_redirect():
    return redirect("/notices.html")

HOME_NOTICE_LIMIT = 3
HOME_NOTICE_MARKER = "<!-- home-notices -->"

def render_home():
    html = (SITE / "index.html").read_text(encoding="utf-8")
    cards = notice_cards(notice_rows())[:HOME_NOTICE_LIMIT]
    if not cards:
        return html
    block = render_template("_home_notices.html", notices=cards)
    if HOME_NOTICE_MARKER in html:
        html = html.replace(HOME_NOTICE_MARKER, block, 1)
    else:
        anchor = re.search(r'<section id="services"', html)
        if anchor:
            html = html[:anchor.start()] + block + html[anchor.start():]
        elif "</main>" in html:
            html = html.replace("</main>", block + "\n</main>", 1)
    return html

def home_response():
    res = app.make_response(render_home())
    res.mimetype = "text/html"
    res.headers["Cache-Control"] = "no-cache"
    return res

@app.route("/")
@app.route("/index.html")
def home():
    return home_response()

@app.route("/<path:filename>")
def files(filename):
    return send_from_directory(SITE, filename)

def create_admin():
    user = input("New user ID: ").strip()
    password = getpass("Password (8+ characters, hidden while typing): ")
    if not user or len(password) < 8:
        sys.exit("User ID is required and the password needs 8 or more characters.")
    with connect() as con:
        con.execute("INSERT INTO users (user_id, password_hash) VALUES (?, ?) "
                    "ON CONFLICT(user_id) DO UPDATE SET password_hash = excluded.password_hash",
                    (user, generate_password_hash(password)))
    print("Admin saved.")

if __name__ == "__main__":
    if sys.argv[1:] == ["create-admin"]:
        create_admin()
    else:
        app.run(host=os.environ.get("HOST", "0.0.0.0"),
                port=int(os.environ.get("PORT", "5000")))
