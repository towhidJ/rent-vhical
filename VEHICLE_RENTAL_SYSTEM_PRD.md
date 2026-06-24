# Vehicle Rental Management System PRD

## Project Overview

Build a complete enterprise-grade Vehicle Rental Management System for managing:

* CNG
* Auto Rickshaw
* Mini Truck
* Pickup
* Covered Van
* Private Rental Vehicles

The application will manage:

* Vehicle Purchase History
* Driver Management
* Daily Rent Collection
* Income & Expense Tracking
* Garage Management
* Vehicle Maintenance
* Tax Token & Fitness Tracking
* Insurance Tracking
* Loan & Installment Management
* Vehicle Profit/Loss Calculation
* Reports & Analytics

The system must support multiple vehicles and provide a complete financial overview of the business.

---

# Technology Stack

## Frontend

* React.js
* TypeScript
* Vite
* Tailwind CSS
* Shadcn UI
* React Query (TanStack Query)
* React Hook Form
* Zod Validation
* Recharts
* Framer Motion

## Backend

* Supabase
* PostgreSQL
* Supabase Auth
* Supabase Storage
* Row Level Security (RLS)

---

# User Roles

## Super Admin

Full System Access

## Manager

Manage:

* Vehicles
* Drivers
* Rentals
* Collections

## Accountant

Manage:

* Income
* Expenses
* Reports

---

# Core Modules

---

## Dashboard

### Statistics Cards

* Total Vehicles
* Active Vehicles
* Vehicles Under Maintenance
* Vehicles In Garage
* Active Rentals
* Today's Collection
* Today's Due
* Monthly Income
* Monthly Expense
* Net Profit

### Charts

#### Monthly Income vs Expense

Display last 12 months.

#### Vehicle Wise Profit

Top earning vehicles.

#### Collection Trend

Daily collection graph.

#### Expense Distribution

Expense category breakdown.

### Alerts

* Tax Token Expiring
* Fitness Expiring
* Insurance Expiring
* Driver License Expiring
* Loan Installment Due
* Rent Due

---

# Vehicle Management

## Vehicle Information

### Basic Details

* Vehicle Code
* Vehicle Type
* Vehicle Name
* Registration Number
* Chassis Number
* Engine Number
* Model Year
* Color

### Purchase Information

* Purchase Date
* Purchase Price
* Seller Name
* Seller Phone

### Current Status

* Active
* On Rent
* Maintenance
* Garage
* Sold

### Documents

* Registration Copy
* Insurance Copy
* Vehicle Image
* Tax Token Copy
* Fitness Copy

### Expiry Information

* Tax Token Expiry Date
* Fitness Expiry Date
* Insurance Expiry Date
* Route Permit Expiry Date

---

# Driver Management

## Driver Profile

* Driver Name
* Father's Name
* Mobile Number
* Address
* NID Number
* Driving License Number
* License Expiry Date

### Uploads

* Driver Photo
* NID Copy
* License Copy

### Security Information

* Guarantor Name
* Guarantor Mobile
* Security Deposit Amount

### Driver Status

* Active
* Blacklisted
* Inactive

---

# Rental Management

## Rental Assignment

Assign a vehicle to a driver.

### Fields

* Vehicle
* Driver
* Start Date
* End Date
* Daily Rent
* Advance Amount
* Security Amount

### Rules

One vehicle cannot have multiple active rentals.

### Rental Status

* Active
* Closed

---

# Daily Rent Collection

Track daily rent collection.

### Fields

* Rental
* Collection Date
* Amount
* Payment Method
* Notes

### Payment Methods

* Cash
* Bank
* Mobile Banking

### Collection Dashboard

Show:

* Today Collection
* Monthly Collection
* Due Collection

---

# Income Management

## Income Categories

* Daily Rent
* Vehicle Sale
* Other Income

### Income Entry

* Date
* Amount
* Category
* Notes

---

# Expense Management

## Expense Categories

### Vehicle Expenses

* Fuel
* Engine Oil
* Tire
* Battery
* Repair
* Maintenance

### Government Expenses

* Tax Token
* Fitness
* Insurance
* Route Permit

### Business Expenses

* Garage Rent
* Staff Salary
* Utility Bills

### Other Expenses

* Miscellaneous

---

# Maintenance Management

Track all servicing activities.

### Service Types

* Engine Oil Change
* Tire Change
* Brake Service
* Battery Replacement
* General Service
* Engine Work

### Maintenance Fields

* Vehicle
* Service Type
* Service Date
* Next Service Date
* Cost
* Notes

### Maintenance Reminder

Generate reminders:

* 7 days before next service
* 30 days before expiry

---

# Garage Management

## Garage Information

* Garage Name
* Address
* Monthly Rent

### Vehicle Allocation

Track:

* Which vehicle is in which garage

### Garage Expenses

* Rent
* Electricity
* Security
* Staff Salary

---

# Loan Management

Track vehicle financing.

### Loan Information

* Vehicle
* Lender Name
* Total Loan Amount
* Installment Amount
* Start Date
* End Date

### Installment Tracking

* Payment Date
* Amount
* Notes

### Dashboard

Show:

* Total Loan
* Paid Amount
* Remaining Due

---

# Notification System

Generate automatic alerts for:

* Tax Token Expiry
* Fitness Expiry
* Insurance Expiry
* Route Permit Expiry
* Driver License Expiry
* Loan Installment Due
* Rent Collection Due
* Maintenance Due

---

# Reports Module

## Vehicle Profit Report

Formula:

## Vehicle Income

# Vehicle Expense

Vehicle Profit

---

## Daily Collection Report

Filter:

* Date Range
* Vehicle
* Driver

---

## Monthly Income Report

Month-wise income.

---

## Monthly Expense Report

Month-wise expenses.

---

## Driver Ledger

Driver transaction history.

---

## Vehicle Ledger

Vehicle transaction history.

---

## Garage Expense Report

Garage wise expenses.

---

## Profit & Loss Report

## Total Income

# Total Expense

Net Profit

---

# Database Tables

## Authentication

users

## Core

vehicles
vehicle_documents
drivers

## Rental

rentals
rent_collections

## Finance

income
expenses

## Maintenance

maintenance_logs

## Garage

garages
garage_expenses
vehicle_garages

## Loan

loans
loan_installments

## Notification

notifications

---

# Business Logic

## Daily Due Calculation

Due =
(Total Rental Days × Daily Rent)
--------------------------------

Collected Amount

---

## Vehicle Profit Calculation

Vehicle Profit =
Rent Income
-----------

## Maintenance Cost

## Repair Cost

## Tax Token Cost

## Insurance Cost

Garage Cost

---

## Overall Profit Calculation

Net Profit =
Total Income
------------

Total Expense

---

# File Upload Requirements

Use Supabase Storage.

Upload:

* Vehicle Images
* Registration Copies
* Insurance Documents
* Driver Photos
* Driver NID
* Driver License

---

# Search & Filters

Every module should support:

* Search
* Sort
* Pagination
* Date Range Filter
* Export Excel
* Export PDF

---

# UI Design Requirements

Create a premium modern dashboard similar to:

* ERP Systems
* Fleet Management Systems
* Modern Admin Panels

### Requirements

* Responsive
* Mobile Friendly
* Dark Mode
* Light Mode
* Professional Design
* Fast Performance

---

# Sidebar Menu

Dashboard

Vehicles

* Vehicle List
* Add Vehicle

Drivers

* Driver List
* Add Driver

Rentals

* Active Rentals
* Rental History

Collections

* Daily Collections

Finance

* Income
* Expenses

Maintenance

Garage

Loans

Reports

Settings

---

# Future Features

## Phase 2

* GPS Tracking
* Driver Mobile App
* SMS Reminder
* WhatsApp Reminder
* QR Vehicle Card
* Fuel Consumption Tracking
* Multi Branch Support
* Multi Company Support
* Bengali Language Support
* Mobile PWA

---

# Success Criteria

The system should allow the owner to know:

* Which vehicle is earning the most
* Which driver has dues
* Total monthly profit
* Total monthly expense
* Upcoming document expiries
* Vehicle maintenance costs
* Complete business health from a single dashboard
