-- Sample Dummy Data for CRM System
-- Run this after schema.sql

USE crm_system;

-- Insert Branches
INSERT INTO branches (name, address, city, state, pincode, phone, email) VALUES
('Mumbai Branch', '123 Business Street, Andheri', 'Mumbai', 'Maharashtra', '400053', '022-12345678', 'mumbai@crm.com'),
('Delhi Branch', '456 Corporate Avenue, Connaught Place', 'New Delhi', 'Delhi', '110001', '011-23456789', 'delhi@crm.com'),
('Bangalore Branch', '789 Tech Park, Whitefield', 'Bangalore', 'Karnataka', '560066', '080-34567890', 'bangalore@crm.com'),
('Chennai Branch', '321 Marina Road, T Nagar', 'Chennai', 'Tamil Nadu', '600017', '044-45678901', 'chennai@crm.com');

-- Insert Shifts
INSERT INTO shifts (branch_id, name, start_time, end_time, description) VALUES
(1, 'Morning Shift', '09:00:00', '18:00:00', 'Standard morning shift'),
(1, 'Evening Shift', '14:00:00', '23:00:00', 'Evening shift'),
(2, 'Morning Shift', '09:00:00', '18:00:00', 'Standard morning shift'),
(2, 'Night Shift', '22:00:00', '06:00:00', 'Night shift'),
(3, 'Morning Shift', '09:00:00', '18:00:00', 'Standard morning shift'),
(4, 'Morning Shift', '09:00:00', '18:00:00', 'Standard morning shift');

-- Insert Users (password is 'password123' hashed)
-- Admin password: admin123
-- Staff password: staff123
INSERT INTO users (name, email, password, role, branch_id, shift_id, phone, status) VALUES
('Admin User', 'admin@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'admin', 1, 1, '9876543210', 'active'),
('Rajesh Kumar', 'rajesh@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 1, 1, '9876543211', 'active'),
('Priya Sharma', 'priya@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 1, 2, '9876543212', 'active'),
('Amit Singh', 'amit@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 2, 3, '9876543213', 'active'),
('Sneha Patel', 'sneha@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 2, 4, '9876543214', 'active'),
('Vikram Reddy', 'vikram@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 3, 5, '9876543215', 'active'),
('Anjali Nair', 'anjali@crm.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyY5Y5Y5Y5Y5', 'staff', 4, 6, '9876543216', 'active');

-- Note: Update passwords with actual bcrypt hashes
-- Use: node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('admin123', 12).then(h => console.log(h));"
-- Then update the INSERT statements above

-- Insert Customers
INSERT INTO customers (name, contact, email, address, city, state, pincode) VALUES
('John Doe', '9123456789', 'john.doe@email.com', '123 Main Street', 'Mumbai', 'Maharashtra', '400001'),
('Jane Smith', '9123456790', 'jane.smith@email.com', '456 Park Avenue', 'Mumbai', 'Maharashtra', '400002'),
('Robert Johnson', '9123456791', 'robert.j@email.com', '789 Market Road', 'Delhi', 'Delhi', '110001'),
('Emily Davis', '9123456792', 'emily.d@email.com', '321 Garden Lane', 'Delhi', 'Delhi', '110002'),
('Michael Brown', '9123456793', 'michael.b@email.com', '654 Tech Street', 'Bangalore', 'Karnataka', '560001'),
('Sarah Wilson', '9123456794', 'sarah.w@email.com', '987 Business Park', 'Bangalore', 'Karnataka', '560002'),
('David Miller', '9123456795', 'david.m@email.com', '147 Beach Road', 'Chennai', 'Tamil Nadu', '600001'),
('Lisa Anderson', '9123456796', 'lisa.a@email.com', '258 Hill Street', 'Chennai', 'Tamil Nadu', '600002'),
('James Taylor', '9123456797', 'james.t@email.com', '369 River View', 'Mumbai', 'Maharashtra', '400003'),
('Mary Thomas', '9123456798', 'mary.t@email.com', '741 Sunset Boulevard', 'Delhi', 'Delhi', '110003');

-- Insert Enquiries
INSERT INTO enquiries (customer_id, type, status, notes, branch_id) VALUES
(1, 'Group Tour', 'New', 'Interested in Goa tour package', 1),
(2, 'Flight Tickets', 'New', 'Need flight tickets to Dubai', 1),
(3, 'Group Tour', 'Converted', 'Kerala tour package enquiry', 2),
(4, 'Flight Tickets', 'New', 'Flight booking for Singapore', 2),
(5, 'Group Tour', 'New', 'Himachal Pradesh tour enquiry', 3),
(6, 'Flight Tickets', 'Converted', 'International flight booking', 3),
(7, 'Group Tour', 'New', 'Rajasthan tour package', 4),
(8, 'Flight Tickets', 'New', 'Domestic flight tickets', 4),
(9, 'Group Tour', 'New', 'North East tour enquiry', 1),
(10, 'Flight Tickets', 'New', 'Flight to London', 2);

-- Insert Queries
INSERT INTO queries (customer_id, stage, priority, nature, source, assigned_to, branch_id, notes) VALUES
(1, 'New', 'High', 'Domestic', 'Website', 2, 1, 'Goa tour package - urgent'),
(2, 'Follow-up', 'Medium', 'International', 'Phone', 3, 1, 'Dubai flight booking'),
(3, 'Converted', 'Low', 'Domestic', 'Referral', 4, 2, 'Kerala tour - converted'),
(4, 'New', 'High', 'International', 'Website', 5, 2, 'Singapore flight'),
(5, 'Follow-up', 'Medium', 'Domestic', 'Walk-in', 6, 3, 'Himachal tour'),
(6, 'Closed', 'Low', 'International', 'Phone', 6, 3, 'International booking completed'),
(7, 'New', 'Medium', 'Domestic', 'Website', 7, 4, 'Rajasthan tour enquiry'),
(8, 'Follow-up', 'High', 'Domestic', 'Referral', 2, 4, 'Domestic flight'),
(9, 'New', 'Low', 'Domestic', 'Website', 3, 1, 'North East tour'),
(10, 'New', 'High', 'International', 'Phone', 4, 2, 'London flight booking'),
(1, 'Follow-up', 'Medium', 'Domestic', 'Website', 2, 1, 'Follow-up call scheduled'),
(2, 'New', 'High', 'International', 'Phone', 3, 1, 'New enquiry from existing customer');

-- Insert Attendance (sample data for last 7 days)
INSERT INTO attendance (user_id, check_in_time, check_out_time, working_hours, status) VALUES
(2, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 9 HOUR, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 18 HOUR, 9.00, 'Present'),
(2, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 9 HOUR, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 18 HOUR, 9.00, 'Present'),
(2, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 9 HOUR, DATE_SUB(NOW(), INTERVAL 5 DAY) + INTERVAL 18 HOUR, 9.00, 'Present'),
(3, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 14 HOUR, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 23 HOUR, 9.00, 'Present'),
(3, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 14 HOUR, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 23 HOUR, 9.00, 'Present'),
(4, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 9 HOUR, DATE_SUB(NOW(), INTERVAL 7 DAY) + INTERVAL 18 HOUR, 9.00, 'Present'),
(4, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 9 HOUR, DATE_SUB(NOW(), INTERVAL 6 DAY) + INTERVAL 18 HOUR, 9.00, 'Present');

-- Insert Leave Requests
INSERT INTO leave_requests (user_id, type, reason, from_date, to_date, status, approved_by) VALUES
(2, 'Leave', 'Personal work', DATE_ADD(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 'Pending', NULL),
(3, 'Permission', 'Medical appointment', CURDATE(), CURDATE(), 'Approved', 1),
(4, 'Leave', 'Family function', DATE_ADD(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 12 DAY), 'Pending', NULL),
(5, 'Leave', 'Vacation', DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Approved', 1);

-- Insert Announcements
INSERT INTO announcements (message, sent_by, total_recipients) VALUES
('Special discount on Goa tour packages this month!', 1, 10),
('New flight routes available. Contact us for details.', 1, 10),
('Holiday season offers - Book now and save!', 1, 10);
