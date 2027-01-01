-- Keep the current chapter executive directory editable in the CMS.
insert into public.chapter_executives (name, role, group_name, sort_order, photo_url, is_published)
select seed.name, seed.role, seed.group_name, seed.sort_order, seed.photo_url, true
from (values
('Mr. Isaac Nyankson','President','Core Executives',1,'https://gnass-cctu.vercel.app/images/Mr.Isaac%20Nyankson.jpeg'),
('Mr. Kwame Boadu Amoah','Vice President','Core Executives',2,'https://gnass-cctu.vercel.app/images/Mr.%20Kwame%20Boadu%20Amoah.png'),
('Dr. Theophilus Frimpong Adu','Patron','Core Executives',3,'https://i.ibb.co/8g8qXx1w/Theophilus-Frimpong-Adu-Chaplain.jpg'),
('Miss Sarah Abena Wienu','Secretary','Core Executives',4,'https://gnass-cctu.vercel.app/images/Sarah%20Abena%20Wienu%20Secretary.jpeg'),
('Mr. Samuel Aidoo','Treasurer','Department Leaders',1,'https://i.ibb.co/HfSyxrxd/Samuel-Aidoo-Treasure.jpg'),
('Mr. Nelson Bayagimbey','Coordinator','Department Leaders',2,'https://gnass-cctu.vercel.app/images/Nelson%20Bayagimbey%20%20Coordinator.jpeg'),
('Miss Tweneboah Jacqueline','Deputy Coordinator','Department Leaders',3,'https://gnass-cctu.vercel.app/images/Tweneboah%20Jacqueline%20Deputy%20Coordinator.jpeg'),
('Miss Takyiwaa Vanuella','Sabbath School Leader','Department Leaders',4,'https://gnass-cctu.vercel.app/images/Takyiwaa%20Vanuella%20Sabbath%20School%20leader.jpeg'),
('Mr. Obeng Ernest','Youth Leader','Department Leaders',5,'https://i.ibb.co/6RzhGX89/Obeng-Ernest-Youth-leader.jpg'),
('Mr. Isaac Apegya','Personal Ministry','Department Leaders',6,'https://i.ibb.co/TBYzQvhJ/Isaac-Apegya-Personal-ministry.jpg'),
('Mr. Emmanuel Sam','Interest Coordinator','Department Leaders',7,'https://i.ibb.co/1GGxpw8T/Emmanuel-Sam-Interest-coordinator.jpg'),
('Mr. Francis Annu','Music Leader','Department Leaders',8,'https://gnass-cctu.vercel.app/images/Francis%20Annu%20%20Music%20leader.jpeg'),
('Mr. Stephen Dwamena','Media and Publicity','Department Leaders',9,'https://gnass-cctu.vercel.app/images/Stephen%20Dwamena%20%20Media%20and%20publicity.JPG'),
('Mr. Bright Appiah','Deacon','Department Leaders',10,'https://gnass-cctu.vercel.app/images/Bright%20Appiah%20Deacon.jpeg'),
('Miss Leticia Quansah','Deaconess','Department Leaders',11,'https://gnass-cctu.vercel.app/images/Leticia%20Quansah%20Deaconess.jpeg'),
('Mr. Enoch Abraham Arthur Newton','Event and Project','Department Leaders',12,'https://gnass-cctu.vercel.app/images/Enoch%20Abraham%20Arthur%20Newton%20%20Event%20and%20project.jpg')
) as seed(name, role, group_name, sort_order, photo_url)
where not exists (select 1 from public.chapter_executives existing where existing.name = seed.name and existing.role = seed.role);
