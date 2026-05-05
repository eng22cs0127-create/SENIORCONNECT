-- Create Database
CREATE DATABASE IF NOT EXISTS seniorconnect_db;
USE seniorconnect_db;

-- ==============================
-- USERS TABLE
-- ==============================
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==============================
-- USER DETAILS TABLE
-- ==============================
CREATE TABLE IF NOT EXISTS user_details (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    age INT NOT NULL,
    state VARCHAR(100) NOT NULL,
    monthly_income DECIMAL(10,2) NOT NULL,
    preferred_language VARCHAR(20) DEFAULT 'en-IN',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==============================
-- SCHEMES TABLE
-- ==============================
CREATE TABLE IF NOT EXISTS schemes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    min_age INT DEFAULT 0,
    max_income DECIMAL(10,2) DEFAULT 9999999,
    state VARCHAR(100) DEFAULT 'ALL',
    level VARCHAR(50) DEFAULT 'State',
    apply_link VARCHAR(500)
);

-- ==============================
-- USER SCHEMES TABLE
-- ==============================
CREATE TABLE IF NOT EXISTS user_schemes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    scheme_id INT NOT NULL,
    recommended_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (scheme_id) REFERENCES schemes(id) ON DELETE CASCADE
);

-- ==============================
-- USER SESSIONS TABLE
-- ==============================
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    token VARCHAR(500) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ==============================
-- INSERT SCHEMES (20) ✅ All links verified
-- ==============================

INSERT INTO schemes (name, description, min_age, max_income, state, level, apply_link) VALUES
('Indira Gandhi National Old Age Pension', 'Monthly pension for senior citizens below poverty line.', 60, 100000, 'ALL', 'Central', 'https://myscheme.gov.in/schemes/ignoaps'),
('Atal Pension Yojana', 'Pension scheme for unorganized sector workers.', 18, 500000, 'ALL', 'Central', 'https://enps.nps-proteantech.in/eNPS/NationalPensionSystem.html'),
('Senior Citizen Savings Scheme', 'High interest savings scheme for seniors.', 60, 9999999, 'ALL', 'Central', 'https://www.indiapost.gov.in/Financial/Pages/Content/SCSS.aspx'),
('Pradhan Mantri Vaya Vandana Yojana', 'Pension scheme for senior citizens.', 60, 9999999, 'ALL', 'Central', 'https://licindia.in/web/guest/pension-schemes'),
('Ayushman Bharat Senior Citizens', 'Free health insurance up to Rs 5 lakhs for senior citizens aged 70 and above.', 70, 9999999, 'ALL', 'Central', 'https://pmjay.gov.in'),

('Karnataka Sandhya Suraksha Yojane', 'Pension for elderly in Karnataka.', 60, 100000, 'Karnataka', 'State', 'https://sevasindhu.karnataka.gov.in'),
('Karnataka Health Scheme', 'Health benefits for Karnataka residents.', 0, 300000, 'Karnataka', 'State', 'https://karunadu.karnataka.gov.in'),

('Maharashtra Old Age Pension', 'Financial assistance for elderly.', 60, 100000, 'Maharashtra', 'State', 'https://aaplesarkar.mahaonline.gov.in'),
('Delhi Old Age Assistance Scheme', 'Monthly pension for elderly in Delhi.', 60, 100000, 'Delhi', 'State', 'https://edistrict.delhigovt.nic.in'),

('Tamil Nadu Pension Scheme', 'Support scheme for senior citizens.', 60, 100000, 'Tamil Nadu', 'State', 'https://www.tnesevai.tn.gov.in'),

('PM Ujjwala Yojana', 'Free LPG connection for low-income families.', 18, 150000, 'ALL', 'Central', 'https://www.pmuy.gov.in'),
('National Social Assistance Programme', 'Social security for vulnerable groups.', 60, 120000, 'ALL', 'Central', 'https://myscheme.gov.in/schemes/ignoaps'),
('Annapurna Scheme', 'Free food grains for senior citizens.', 65, 100000, 'ALL', 'Central', 'https://myscheme.gov.in/schemes/annapurna-scheme'),

('Rajasthan Pension Scheme', 'Pension for senior citizens in Rajasthan.', 60, 100000, 'Rajasthan', 'State', 'https://sso.rajasthan.gov.in'),
('UP Old Age Pension', 'Financial support for elderly in UP.', 60, 100000, 'Uttar Pradesh', 'State', 'https://sspy-up.gov.in'),

('Kerala Welfare Pension', 'Welfare pension for elderly in Kerala.', 60, 100000, 'Kerala', 'State', 'https://welfarepension.lsgkerala.gov.in'),
('West Bengal Old Age Pension', 'State pension scheme.', 60, 100000, 'West Bengal', 'State', 'https://socialsecurity.wb.gov.in'),

('Gujarat Vrudh Pension Yojana', 'Old age pension in Gujarat.', 60, 100000, 'Gujarat', 'State', 'https://esamajkalyan.gujarat.gov.in'),
('Bihar Mukhyamantri Pension', 'Pension for elderly in Bihar.', 60, 100000, 'Bihar', 'State', 'https://serviceonline.bihar.gov.in'),

('Haryana Old Age Samman Allowance', 'Monthly pension in Haryana.', 60, 100000, 'Haryana', 'State', 'https://socialjusticehry.gov.in');