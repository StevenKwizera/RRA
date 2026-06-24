# 🚀 Local Setup Guide - No Docker

## ✅ Current Status
- ✅ Java 22 - Installed
- ✅ Maven 3.9.12 - Installed
- ✅ Node.js 22.17.0 - Installed
- ✅ npm 11.6.2 - Installed
- ✅ PostgreSQL 16 & 17 - Installed & Running
- ✅ Configuration Fixed - Backend now points to localhost

---

## 📋 Complete Setup Steps

### **Step 1: Create Database in pgAdmin**

1. **Open pgAdmin**
2. **Connect to your PostgreSQL server** (usually localhost)
3. **Right-click on "Databases"** → **Create** → **Database**
4. **Database name**: `rra_tax_db`
5. **Owner**: `postgres`
6. Click **Save*

**OR use command line**:
```powershell
# Open PowerShell and run:
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -c "CREATE DATABASE rra_tax_db;"
# Enter password when prompted (usually 'postgres' or 'ksteven')
```

---

### **Step 2: Load Sample Data**

**Option A - Using pgAdmin (Easier)**:
1. In pgAdmin, **right-click on `rra_tax_db`**
2. Select **Query Tool**
3. Click **Open File** (folder icon)
4. Navigate to: `c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-backend\extra_sql_dump.sql`
5. Click **Execute** (▶️ play button)
6. Wait for success message

**Option B - Using Command Line**:
```powershell
# Run this command:
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -d rra_tax_db -f "c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-backend\extra_sql_dump.sql"
```

**Expected Result**: 
- Tables created: users, tax_collections, tax_declarations, audit_cases
- Sample data: 3 users, 5000 tax collections, 3000 declarations, 500 audit cases

---

### **Step 3: Verify Database Setup**

In pgAdmin Query Tool, run:
```sql
-- Check users
SELECT * FROM users;
-- Should show 3 users (admin, manager, analyst)

-- Check tax collections
SELECT COUNT(*) FROM tax_collections;
-- Should show 5000

-- Check declarations
SELECT COUNT(*) FROM tax_declarations;
-- Should show 3000
```

---

### **Step 4: Start Backend (Spring Boot)**

**Open Terminal 1:**
```powershell
# Navigate to backend folder
cd "c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-backend"

# Start backend
mvn spring-boot:run
```

**Wait for this message**:
```
Started TaxDashboardApplication in X.XXX seconds (JVM running for X.XXX)
Tomcat started on port(s): 5000 (http)
```

**Test Backend**:
Open browser and go to: `http://localhost:5000/api`
- Should NOT show "connection refused"
- Might show error page but that's OK (means it's running)

---

### **Step 5: Start Frontend (React)**

**Open Terminal 2** (keep Terminal 1 running):
```powershell
# Navigate to frontend folder
cd "c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-frontend"

# Install dependencies (if first time)
npm install

# Start frontend
npm start
```

**Expected**:
- Browser opens automatically at `http://localhost:3000`
- Shows login page

---

### **Step 6: Login & Test**

**Login Credentials**:
- Email: `admin@rra.gov.rw`
- Password: `Welcome2024!`

**What to check**:
1. ✅ Login succeeds (no errors)
2. ✅ Redirects to dashboard
3. ✅ Dashboard shows statistics (numbers, not "0" or "loading...")
4. ✅ Charts display data
5. ✅ No errors in browser console (press F12)

---

## 🔧 Troubleshooting

### Problem: "Database connection failed"
**Solution**: Check PostgreSQL password in `application.properties`
```properties
# File: rra-tax-backend/src/main/resources/application.properties
# Line 8 - Make sure password matches your PostgreSQL password
spring.datasource.password=ksteven
# Change to your actual password if different
```

### Problem: "Port 5000 already in use"
**Solution**: Kill existing process
```powershell
# Find process using port 5000
netstat -ano | findstr :5000

# Kill it (replace PID with actual number)
taskkill /PID <PID> /F
```

### Problem: "Cannot find database rra_tax_db"
**Solution**: Create database (see Step 1)

### Problem: "Login fails - 401 Unauthorized"
**Solution**: Check backend logs for errors, ensure database has users table with data

---

## 📊 Verify Everything is Working

**Terminal 1 (Backend)**: Should show:
```
INFO  Started TaxDashboardApplication
INFO  Tomcat started on port(s): 5000
```

**Terminal 2 (Frontend)**: Should show:
```
Compiled successfully!
webpack compiled with 0 errors
```

**Browser**: Should show:
- Login page loads
- Can login successfully
- Dashboard displays data from database
- Numbers change when date range changes

---

## 🎯 Quick Reference

### Start Everything (After Initial Setup)

**Terminal 1 - Backend**:
```powershell
cd "c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-backend"
mvn spring-boot:run
```

**Terminal 2 - Frontend**:
```powershell
cd "c:\Users\kwize\OneDrive\Desktop\FF\Final Project (1)\Final Project (1)\Final Project\rra-tax-frontend"
npm start
```

**Stop Everything**:
- Press `Ctrl+C` in both terminals

---

## ✅ Success Checklist

```
☐ PostgreSQL service running
☐ Database rra_tax_db created
☐ Sample data loaded (verified with SELECT COUNT(*))
☐ Backend configuration updated (localhost, password correct)
☐ Backend starts without errors (port 5000)
☐ Frontend starts without errors (port 3000)
☐ Can access http://localhost:3000
☐ Login works
☐ Dashboard shows data from database
☐ No console errors
```

---

**Now you're running completely locally - No Docker needed!** 🎉
