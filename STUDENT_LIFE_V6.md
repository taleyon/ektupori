# Ektu Pori — Student Life & University Modules (v6)

Ektu Pori now includes a Student Center alongside the existing BCS preparation workspace.

## Student Center modules

- **University & GPA Planner:** editable marks-to-grade-point scale; credit-weighted CGPA; previous CGPA/credits; course-level marks, credits and grade points; target CGPA planner showing the required GPA across future credits and a projected CGPA using an expected future GPA.
- **Lab Report Studio:** editable university, department, course, experiment, instructor and student details; live A4 cover preview; save cover drafts; Print / Save as PDF.
- **Assignments & Projects:** task type, course, deadline, priority, status and notes.
- **Class Routine & Attendance:** weekly class schedule and present/absent records with attendance percentage.
- **Habits & Skills:** daily habit completion and skill-progress tracking.
- **Career & Scholarships:** job, internship, scholarship, higher-study and certification opportunity tracker.
- **Student Finance:** income, expense and balance ledger.
- **Document Vault:** browser-local document details and optional file data.
- **Research & Reference Library:** paper, book, journal, dataset and website references.

## Data and privacy

Student Center records are stored in IndexedDB on the current browser and device. They are not uploaded to GitHub or Cloudflare. Use the app's Backup Export / Restore to move records to another device. Document Vault file data is included in the app backup.

## GPA calculation

CGPA uses credit-weighted points:

`CGPA = (Previous CGPA × Previous Credits + Σ(Course Grade Point × Course Credit)) ÷ Total Credits`

The grade scale is editable to match the student's university. The future target planner calculates the average GPA needed over the entered remaining credits and a projected CGPA using the expected future GPA.

## Deployment

Cloudflare Pages should publish from the GitHub `main` branch with the website root as the output directory. Keep `index.html`, `student-suite.js`, `student-suite.css`, `sw.js`, `manifest.webmanifest`, `_headers`, `_redirects`, and the `icons/` directory at the repository root.
