"""Quick script to add the missing expires_at column and seed bookings/payments/chat."""
import sqlite3, os

db_path = os.path.join(os.path.dirname(__file__), 'db.sqlite3')
conn = sqlite3.connect(db_path)
c = conn.cursor()

# Check columns
c.execute("PRAGMA table_info(bookings)")
cols = [row[1] for row in c.fetchall()]
print(f"Current bookings columns: {cols}")

if 'expires_at' not in cols:
    c.execute("ALTER TABLE bookings ADD COLUMN expires_at datetime NULL")
    conn.commit()
    print("✅ Added 'expires_at' column to bookings table")
else:
    print("⏩ 'expires_at' column already exists")

# Show all tables
c.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name")
tables = [row[0] for row in c.fetchall()]
print(f"\nAll tables: {tables}")

for t in tables:
    if t.startswith('sqlite_') or t.startswith('django_') or t.startswith('auth_'):
        continue
    c.execute(f"SELECT COUNT(*) FROM [{t}]")
    count = c.fetchone()[0]
    print(f"  {t}: {count} rows")

conn.close()
print("\nDone! Now run: python seed_data.py")
