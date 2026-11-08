import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

database_url = os.getenv("DATABASE_URL")

if not database_url:
    raise RuntimeError(
        "DATABASE_URL kosong. Periksa file backend/.env"
    )

if database_url.startswith("postgresql://") and "+psycopg" not in database_url:
    try:
        import psycopg2
    except ImportError:
        database_url = database_url.replace("postgresql://", "postgresql+psycopg://", 1)

engine = create_engine(
    database_url,
    pool_pre_ping=True,
)

try:
    with engine.connect() as connection:
        database = connection.execute(
            text("SELECT current_database()")
        ).scalar_one()

        vector_enabled = connection.execute(
            text("""
                SELECT EXISTS (
                    SELECT 1
                    FROM pg_extension
                    WHERE extname = 'vector'
                )
            """)
        ).scalar_one()

        print("Database connection: OK")
        print(f"Database: {database}")
        print(f"pgvector enabled: {vector_enabled}")

finally:
    engine.dispose()
