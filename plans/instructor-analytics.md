# Instructor Analytics Dashboard PRD

## Problem Statement

Instructors on the Cadence platform have no visibility into how their courses are performing financially or educationally. They can see individual student progress on the students roster page, but there's no aggregated view of revenue, enrollment trends, ratings, or completion rates across their courses. Without this data, instructors can't make informed decisions about pricing, content improvements, or where to focus their efforts.

## Solution

A dedicated instructor analytics dashboard accessible at `/instructor/analytics` that provides a consolidated view of performance metrics across all of an instructor's courses. The page features summary cards showing all-time totals, a revenue-over-time line chart filtered by time period, and a per-course breakdown table. Admins can access any instructor's analytics via a link from the admin users page.

## User Stories

1. As an instructor, I want to see my total all-time revenue across all courses, so that I know how much I've earned on the platform.
2. As an instructor, I want to see my total all-time enrollment count, so that I understand my reach.
3. As an instructor, I want to see my average course rating across all courses, so that I know how students perceive my content quality.
4. As an instructor, I want to see my overall completion rate across all courses, so that I know if students are finishing what they start.
5. As an instructor, I want to see a line chart of revenue over time, so that I can spot trends and growth patterns.
6. As an instructor, I want to filter the chart and table by last 7 days, 30 days, 90 days, or 12 months, so that I can focus on different time horizons.
7. As an instructor, I want the default time period to be "last 30 days" when I first visit, so that I immediately see recent performance.
8. As an instructor, I want the selected time period stored in the URL, so that I can bookmark or share a specific view.
9. As an instructor, I want the summary cards to always show all-time data regardless of the time filter, so that I have a stable reference point.
10. As an instructor, I want to see a per-course breakdown table showing revenue, enrollments, average rating, and completion rate, so that I can compare courses.
11. As an instructor, I want the per-course table filtered by the selected time period, so that I can see recent performance per course.
12. As an instructor, I want to see a friendly empty state message when I have no courses or no revenue, so that I'm not confused by a blank page.
13. As an instructor, I want the analytics page to only show data for MY courses, so that I can't see other instructors' data.
14. As an admin, I want to view any instructor's analytics dashboard, so that I can understand platform performance by instructor.
15. As an admin, I want a "View Analytics" link on the admin users page next to each instructor, so that I can quickly navigate to their dashboard.
16. As an admin, I want the instructor's name displayed on the dashboard when viewing another instructor's analytics, so that I know whose data I'm looking at.
17. As a student, I should NOT be able to access the analytics page, so that instructor data remains private.
18. As an instructor, I want the revenue displayed in dollars (converted from cents), so that it's human-readable.
19. As an instructor, I want the completion rate shown as a percentage, so that it's easy to understand at a glance.
20. As an instructor, I want the line chart to aggregate revenue by day (for 7d/30d), by week (for 90d), or by month (for 12mo), so that the chart isn't too noisy or too sparse.
21. As an instructor, I want the analytics page accessible from the sidebar navigation, so that I can find it easily.
22. As an instructor, I want the page to load quickly even with many courses and purchases, so that I'm not waiting around.
23. As an instructor, I want to export my analytics data as a CSV file, so that I can analyze it in spreadsheets or external tools.
24. As an instructor, I want to export my analytics as a formatted PDF report, so that I can share it with stakeholders or keep records.
25. As an instructor, I want the export to include summary totals, revenue time series, and per-course breakdown, so that I get a complete snapshot.
26. As an instructor, I want the export to respect the currently selected time period, so that I get data for the period I'm viewing.

## Implementation Decisions

### Route & Access Control

- New route: `/instructor/analytics` for the instructor's own dashboard
- Admin access: `/instructor/analytics?instructorId=123` — admins can pass an instructorId query param to view another instructor's data
- If a non-admin tries to pass `instructorId`, ignore it and show their own data
- If a student visits, redirect to `/courses`

### Summary Cards (4 cards, always all-time)

- **Total Revenue**: sum of `purchases.pricePaid` for all instructor's courses, displayed in dollars
- **Total Enrollments**: count of `enrollments` rows for all instructor's courses
- **Average Rating**: weighted average of `course_ratings.rating` across all instructor's courses (or "No ratings yet" if none)
- **Completion Rate**: (enrollments with completedAt / total enrollments) × 100, as a percentage

### Revenue Line Chart

- X-axis: time buckets based on selected period
  - 7 days / 30 days: daily buckets
  - 90 days: weekly buckets
  - 12 months: monthly buckets
- Y-axis: revenue in dollars
- Data source: `purchases.createdAt` filtered to the selected period
- Use a charting library (e.g., recharts) for the line chart component

### Per-Course Table (filtered by time period)

- Columns: Course Name, Revenue, Enrollments, Avg Rating, Completion Rate
- Rows: one per course owned by the instructor
- Revenue and enrollments are filtered to the selected time period
- Rating and completion rate may be all-time (ratings don't have strong time relevance)
- Sorted by revenue descending by default

### Time Period Filter

- Options: "7 days", "30 days", "90 days", "12 months"
- Stored in URL: `?period=7d` / `?period=30d` / `?period=90d` / `?period=12mo`
- Default: `30d` if no param present
- Affects: chart and table. Does NOT affect summary cards.

### Navigation

- Add "Analytics" link to the sidebar for instructors (below "My Courses")
- Add "View Analytics" link on admin users page for each instructor-role user

### Analytics Service

- New service: `analyticsService.ts`
- Functions:
  - Get total revenue for instructor (all-time)
  - Get total enrollments for instructor (all-time)
  - Get average rating for instructor (all-time)
  - Get completion rate for instructor (all-time)
  - Get revenue time series for instructor (filtered by period)
  - Get per-course breakdown for instructor (filtered by period)

### Export (CSV & PDF)

- Two export buttons on the dashboard: "Export CSV" and "Export PDF"
- Both exports include: summary card totals, revenue time series data points, and per-course breakdown table
- Exports respect the currently selected time period filter
- CSV: plain comma-separated file with headers, generated server-side via an API route (e.g., `/instructor/analytics/export?format=csv&period=30d`)
- PDF: formatted report with the same layout as the dashboard, generated server-side using a PDF library (e.g., pdfkit or similar)
- File download triggered immediately on button click

### Empty States

- No courses: "You haven't created any courses yet. Create your first course to see analytics."
- No revenue: "No revenue data yet. Once students purchase your courses, analytics will appear here."

## Out of Scope

- Individual student-level analytics (already exists on the students roster page)
- Quiz pass rates and lesson drop-off rates (may be added later)
- Revenue forecasting or projections
- Email reports or scheduled digests
- Comparison between instructors (admin can view individually but no side-by-side)
- Real-time updates (page refresh to see new data)
- Mobile-specific responsive layout optimizations

## Further Notes

- Revenue is stored in cents (`purchases.pricePaid`). Always divide by 100 for display.
- The chart library (recharts or similar) will need to be installed as a new dependency.
- Time period filtering should use `>=` date comparisons on `createdAt` columns.
- Consider adding the analytics route to the layout so it benefits from the shared sidebar/header.
- The admin "View Analytics" link should only appear next to users with role "instructor".
