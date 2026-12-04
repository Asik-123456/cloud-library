CREATE TABLE IF NOT EXISTS books (
  id SERIAL PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(100) NOT NULL,
  year INTEGER,
  genre VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW()
);

INSERT INTO books (title, author, year, genre) VALUES
('Абай жолы', 'Мұхтар Әуезов', 1942, 'Роман'),
('Қан мен тер', 'Әбдіжәміл Нұрпейісов', 1970, 'Роман'),
('Көшпенділер', 'Ілияс Есенберлин', 1976, 'Тарихи роман'),
('Ақ кеме', 'Шыңғыс Айтматов', 1970, 'Повесть'),
('Қыз Жібек', 'Халық ауыз әдебиеті', 1900, 'Жыр');