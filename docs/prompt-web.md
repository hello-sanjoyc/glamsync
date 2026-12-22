Create a complete frontend application for a SaaS-based Beauty Business Suite named “Glamsync” using the latest versions of:

- Next.js App Router
- TypeScript
- Tailwind CSS
- React Query / TanStack Query
- Lucide React Icons
- Axios
- React Hook Form + Zod
- Zustand for lightweight UI/session state if needed
- Reusable component architecture
- Responsive design for desktop, tablet, and mobile

The app is for makeup artists, beauty studios, salons, bridal makeup professionals, and beauty business owners to manage bookings, clients, calendars, packages, payments, marketing, reviews, and settings.

The design style must be 100% same as https://glamsync.app

Application Structure:
Create two separate layouts:

1. Public Layout
   Used for:

- Landing page
- Pricing page
- Login page
- Register page
- Forgot password page
- Demo booking page

2. Authenticated Layout
   Used after login for dashboard/admin pages.
   It must include:

- Left sidebar
- Top header
- Main content area
- Responsive mobile sidebar drawer
- User profile dropdown
- Notification icon
- Search bar
- Breadcrumb/page title area

Use Next.js route groups like:

app/
(public)/
layout.tsx
page.tsx
pricing/
page.tsx
login/
page.tsx
register/
page.tsx
forgot-password/
page.tsx
book-demo/
page.tsx

(dashboard)/
layout.tsx
dashboard/
page.tsx
appointments/
page.tsx
calendar/
page.tsx
clients/
page.tsx
services/
page.tsx
packages/
page.tsx
payments/
page.tsx
marketing/
page.tsx
reviews/
page.tsx
settings/
page.tsx

Landing Page Requirements:
The landing page must look 100% same to the provided website link.

Sections to create:

1. Header / Navbar

- Logo on left: “Glamsync+” with subtitle “Beauty Business Suite”
- Nav links:
    - Features with dropdown indicator
    - Pricing
    - For Business with dropdown indicator
    - Resources with dropdown indicator
    - About Us
- Right side:
    - Sign in
    - Start Free Trial button
- Sticky header with white background and subtle border
- Mobile hamburger menu

2. Hero Section
   Layout:

- Left side: headline and CTAs
- Right side: large laptop/dashboard mockup with mobile booking mockup in front

Hero text:
“Manage bookings.
Grow your beauty business.”

Subtext:
“The all-in-one platform for makeup artists and beauty studios to manage bookings, clients, payments and more.”

Buttons:

- Start Free Trial
- Book a Demo

Below buttons, show 3 benefit items with icons:

- Save time — with smart automation
- Stay organized — and never miss a booking
- Delight clients — with a premium experience

Hero visual:
Create a dashboard mockup card showing:

- Top search bar
- Welcome message
- Stats cards:
    - Total Bookings: 128
    - Upcoming Today: 6
    - Total Revenue: ₹1,28,450
    - New Clients: 32
- Upcoming appointments list
- Recent bookings list
- Top services progress bars

Create a mobile phone mockup overlapping the dashboard:

- Book Appointment title
- Step indicators
- Service card
- Calendar
- Available slots
- Confirm button

3. Trust / Brand Strip
   Show:

- “Trusted by beauty professionals worldwide”
- Stats:
    - 10,000+ Beauty Pros
    - 2M+ Appointments Managed
    - 4.9/5 Average Rating
- Brand names:
    - LAKMÉ
    - NYKAA
    - MAC
    - BOBBI BROWN
    - Huda Beauty

4. Features Section
   Title:
   “Everything you need to run your beauty business”

Create 7 feature cards:

- Online Booking
- Calendar Management
- Portfolio Showcase
- Package Management
- Automated Reminders
- Secure Payments
- Client Management

Each card should have:

- Lucide icon inside soft rose square
- Title
- Short description

5. How It Works Section
   Title:
   “How Glamsync works”

Create 3 steps horizontally:

1. Create Your Profile
   “Sign up and set up your business profile, services and availability.”
2. Share & Get Bookings
   “Share your booking link and start receiving appointments.”
3. Manage & Grow
   “Manage your calendar, clients, payments and grow your brand.”

Use numbered rose circles and arrow separators.

6. Dashboard Highlight Section
   Create a blush gradient section with:
   Left content:
   Title:
   “Powerful dashboard.
   Total control.”

Text:
“Get actionable insights, track revenue, monitor bookings and manage your business all from one beautiful dashboard.”

Bullet points:

- Real-time booking overview
- Revenue analytics & trends
- Top services & popular days
- Client growth & retention

Button:
“Explore Dashboard”

Right content:
Large dashboard preview containing:

- Sidebar mini menu
- Analytics overview cards
- Revenue line chart style mockup
- Booking calendar schedule card

7. Testimonials Section
   Title:
   “Loved by beauty professionals”

Create 3 testimonial cards:

- Riya Mehta — Makeup Artist
- Anjali Kapoor — Bridal Makeup Artist
- Simran Kaur — Beauty Studio Owner

Each card should have:

- Avatar placeholder/image style circle
- Name
- Role
- 5 stars
- Testimonial quote

Add left/right circular carousel buttons visually, even if not functional.

8. Pricing Section
   Title:
   “Simple pricing. Powerful features.”

Create 3 pricing cards:
Starter:

- ₹799/month
- Up to 100 bookings/month
- 1 Staff Account
- Online Booking Page
- Automated Reminders

Pro:

- ₹1,999/month
- Mark as “Most Popular”
- Unlimited bookings
- 5 Staff Accounts
- Advanced Reports
- WhatsApp & Email Reminders
- Online Payments

Business:

- ₹3,499/month
- Unlimited bookings
- Unlimited Staff Accounts
- Custom Packages
- Advanced Analytics
- Priority Support

Add CTA buttons to each plan.

9. FAQ Section
   Questions:

- Can I use Glamsync as a solo makeup artist?
- Can clients book appointments online?
- Does Glamsync support payment collection?
- Can I manage multiple staff members?
- Can I send reminders to clients?

10. Final CTA Section
    Title:
    “Ready to grow your beauty business?”
    Subtitle:
    “Start managing bookings, clients and payments from one beautiful platform.”
    Buttons:

- Start Free Trial
- Book a Demo

11. Footer
    Columns:

- Product
    - Features
    - Pricing
    - Dashboard
    - Mobile Booking
- Business
    - Makeup Artists
    - Beauty Studios
    - Salons
    - Bridal Teams
- Resources
    - Blog
    - Help Center
    - Guides
    - Contact
- Company
    - About
    - Privacy Policy
    - Terms

Authenticated Dashboard Layout:
Create left sidebar matching the second attached image.

Sidebar items:

- Dashboard
- Appointments
- Calendar
- Clients
- Services
- Packages
- Payments
- Marketing
- Reviews
- Settings

Use Lucide icons:

- LayoutDashboard
- CalendarCheck
- CalendarDays
- Users
- Scissors or Sparkles
- Package
- CreditCard
- Megaphone
- Star
- Settings

Sidebar requirements:

- Logo at top
- Active item with soft rose background and rose text
- Hover state
- Compact clean spacing
- Mobile collapsible drawer
- Logout button at bottom
- User profile mini card at bottom if space allows

Dashboard Pages:
Each authenticated page should be implemented with realistic UI components, not blank pages.

1. Dashboard Page
   Include:

- Welcome header: “Welcome back, Riya”
- Date filter dropdown
- Stats cards:
    - Total Bookings
    - Today’s Appointments
    - Monthly Revenue
    - New Clients
- Revenue overview chart mockup
- Upcoming appointments table
- Recent bookings card
- Top services card
- Booking calendar preview

2. Appointments Page
   Include:

- Page title
- Create Appointment button
- Filters: status, date, service
- Appointments table with:
    - Client
    - Service
    - Date
    - Time
    - Staff
    - Status
    - Amount
    - Actions
- Status badges:
    - Confirmed
    - Pending
    - Completed
    - Cancelled

3. Calendar Page
   Include:

- Month/week/day style calendar UI
- Left mini calendar
- Main schedule grid
- Appointment blocks in rose/yellow/green soft colors
- Button: Add Booking

4. Clients Page
   Include:

- Client list table/card grid
- Search clients
- Add Client button
- Fields:
    - Name
    - Phone
    - Email
    - Last Visit
    - Total Bookings
    - Total Spend
    - Preferences
- Client profile drawer or card UI placeholder

5. Services Page
   Include:

- Service cards/table
- Add Service button
- Fields:
    - Service name
    - Category
    - Duration
    - Price
    - Status
- Example services:
    - Bridal Makeup
    - Party Makeup
    - Engagement Makeup
    - Hair Styling
    - Saree Draping

6. Packages Page
   Include:

- Package cards
- Add Package button
- Fields:
    - Package name
    - Included services
    - Price
    - Validity
    - Bookings count
- Example packages:
    - Bridal Premium Package
    - Party Ready Package
    - Engagement Glow Package

7. Payments Page
   Include:

- Revenue stats
- Payment transactions table
- Filters: paid, pending, failed, refunded
- Fields:
    - Invoice ID
    - Client
    - Service/Package
    - Amount
    - Payment Method
    - Status
    - Date

8. Marketing Page
   Include:

- Campaign cards
- Reminder automation cards
- WhatsApp campaign mockup
- Email campaign mockup
- Promo coupon section
- CTA: Create Campaign

9. Reviews Page
   Include:

- Average rating card
- Rating distribution bars
- Review list
- Reply button
- Example reviews from clients

10. Settings Page
    Use tabbed settings layout:

- Business Profile
- Booking Preferences
- Staff Management
- Payment Settings
- Notifications
- Integrations
- Subscription
- Security

Include forms with inputs, switches, and buttons.

Components to Create:
Create reusable components under components/:

components/
public/
PublicNavbar.tsx
PublicFooter.tsx
HeroSection.tsx
FeatureCard.tsx
PricingCard.tsx
TestimonialCard.tsx
DashboardMockup.tsx
MobileBookingMockup.tsx

dashboard/
DashboardSidebar.tsx
DashboardHeader.tsx
StatCard.tsx
DataTable.tsx
PageHeader.tsx
StatusBadge.tsx
ChartMockup.tsx
CalendarMockup.tsx

ui/
Button.tsx
Card.tsx
Input.tsx
Select.tsx
Badge.tsx
Modal.tsx
Dropdown.tsx
Tabs.tsx
Avatar.tsx
EmptyState.tsx

Data:
Use local mock data in:
lib/mock-data.ts

Mock data should include:

- Appointments
- Clients
- Services
- Packages
- Payments
- Reviews
- Campaigns
- Dashboard stats

React Query:
Set up TanStack Query provider.
Even though data is mocked, create service functions that simulate API calls using promises.

Example structure:
services/
dashboard.service.ts
appointments.service.ts
clients.service.ts
services.service.ts
packages.service.ts
payments.service.ts
reviews.service.ts
marketing.service.ts

Use React Query hooks:
hooks/
useDashboard.ts
useAppointments.ts
useClients.ts
useServices.ts
usePackages.ts
usePayments.ts
useReviews.ts
useMarketing.ts

Axios:
Create:
lib/axios.ts

Even if no backend exists yet, configure baseURL from:
NEXT_PUBLIC_API_BASE_URL

Authentication:
Create simple mock auth flow:

- Login page
- Register page
- Store fake token in localStorage
- Redirect to /dashboard after login
- Protect dashboard layout client-side
- Logout clears token and redirects to /login

Do not overbuild authentication. Keep it frontend-only mock but structured so real API auth can be added later.

Styling Requirements:
Use Tailwind CSS with custom theme colors:

- rosePrimary
- roseDark
- blush
- cream
- charcoal

Add global styles for:

- body background
- typography
- smooth scrolling
- reusable gradient backgrounds

Use elegant typography:

- Headings should look premium and editorial
- Body text should be clean and readable

Responsiveness:
Must work well on:

- Extra Large Screen 1920px
- Desktop 1440px
- Laptop 1024px
- Tablet
- Mobile

Mobile:

- Landing hero should stack
- Dashboard mockup should scale down
- Pricing cards stack
- Sidebar becomes drawer
- Tables should be horizontally scrollable or transformed into cards

Important UI Details:

- Use Lucide icons consistently
- Use soft shadows, not harsh shadows
- Use rounded-2xl cards
- Use border and background layering
- Use rose gradient buttons
- Add hover effects
- Add loading skeletons for React Query pages
- Add empty states where relevant
- Add error states for queries

Code Quality:

- Use TypeScript properly
- Avoid any type where possible
- Components should be clean and reusable
- Avoid massive page files
- Keep mock data separate
- Use semantic HTML
- Use accessible buttons and form labels
- Use clear naming

Deliverables:
Generate the complete frontend app code with all files needed.

Also include:

- package.json
- tailwind.config.ts
- postcss.config.js
- next.config.ts
- tsconfig.json
- app/providers.tsx
- app/globals.css
- README.md with setup instructions

Commands:
Use:
npm install
npm run dev

Expected Result:
A polished SaaS frontend app where:

- Public landing page visually resembles the attached Glamsync design
- Public pages use public layout
- Authenticated dashboard pages use sidebar layout
- Dashboard contains all pages listed in the sidebar image
- React Query is wired with mock service calls
- App is ready for backend API integration later
