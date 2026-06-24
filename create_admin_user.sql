-- Insert new admin user Steven Kwizera
INSERT INTO users (email, password, name, role, department, phone, active, created_at) VALUES 
('kwizerasteven2000@gmail.com', '$2a$10$N9qo8uLOickgx2ZMRZoMKewwXZU6MssJjv079EnGv', 'Steven Kwizera', 'ADMINISTRATOR', 'IT Administration', '0788123456', true, NOW());
