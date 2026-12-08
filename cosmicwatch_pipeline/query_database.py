import sqlite3

connection = sqlite3.connect("data/database/cosmicwatch.db")

cursor = connection.cursor()

# Query 1:
cursor.execute("""
    SELECT des, cd, dist, v_rel
    FROM asteroid_approaches
    LIMIT 10
""")

records = cursor.fetchall()

for record in records:
    print(record)

# Query 2:
cursor.execute("""
    SELECT des, cd, dist, v_rel
    FROM asteroid_approaches
    WHERE dist < 0.01
""")

records = cursor.fetchall()

print("\nClose approaches below 0.01 AU:")

for record in records:
    print(record)


# Query 3:
cursor.execute("""
    SELECT des, cd, v_rel
    FROM asteroid_approaches
    ORDER BY v_rel DESC
    LIMIT 10
""")

records = cursor.fetchall()

print("\n10 fastest approaches:")

for record in records:
    print(record)


# Query 4:
cursor.execute("""
    SELECT
        strftime('%Y', cd) AS year,
        COUNT(*) AS total_approaches
    FROM asteroid_approaches
    GROUP BY year
    ORDER BY year
""")

records = cursor.fetchall()

print("\nApproaches per year:")

for record in records:
    print(record)


# Query 5:
cursor.execute("""
    SELECT COUNT(*)
    FROM asteroid_approaches
""")

print("\nTotal records:")
print(cursor.fetchone())


# Query 6:
cursor.execute("""
    SELECT
        MIN(cd),
        MAX(cd)
    FROM asteroid_approaches
""")

print("\nDate coverage:")
print(cursor.fetchone())


# Query 7:
cursor.execute("""
    SELECT
        COUNT(*) AS total_records,
        COUNT(dist) AS available_distances,
        COUNT(v_rel) AS available_velocities
    FROM asteroid_approaches
""")

print("\nMissing value check:")
print(cursor.fetchone())

# Query 8:
cursor.execute("""
    SELECT
        strftime('%Y', cd) AS year,
        ROUND(AVG(dist), 6) AS average_distance,
        ROUND(AVG(v_rel), 3) AS average_velocity
    FROM asteroid_approaches
    GROUP BY year
    ORDER BY year
""")

records = cursor.fetchall()

print("\nYearly average distance and velocity:")

for record in records:
    print(record)


# Query 9:
cursor.execute("""
    SELECT
        des,
        cd,
        dist,
        v_rel
    FROM asteroid_approaches
    ORDER BY dist ASC
    LIMIT 1
""")

records = cursor.fetchall()

print("\nClosest asteroid approach:")

for record in records:
    print(record)

connection.close()