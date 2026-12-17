একটু পড়ি | BCS Study Desk v5.3 — Newspaper, Vocabulary Print & Negative Marking
=================================================================================

এই আপডেটে যা যোগ হয়েছে
----------------------
1. MCQ Negative Marking — প্রতি সঠিক উত্তরের নম্বর, ভুল উত্তরের কাটা এবং ফাঁকা রাখার কাটা নিজে নির্ধারণ করা যাবে। ডিফল্ট: +1, -0.25, 0। ফলাফলে net score, accuracy, wrong ও unanswered আলাদা দেখা যাবে। Settings IndexedDB-তে save এবং Backup-এ অন্তর্ভুক্ত।
2. Newspaper & Vocabulary Page — Prothom Alo Official E-Paper ও The Daily Star Opinion অফিসিয়াল Reader iframe-এ দেখানোর চেষ্টা করে, এবং প্রকাশকের পেজে সরাসরি যাওয়ার লিংক রাখে।
3. Newspaper Vocabulary Capture — পড়া থেকে বাছাই করা শব্দ, নিজের বাংলা অর্থ, synonym, antonym, example, article title এবং source URL Vocabulary Collection-এ সংরক্ষণ করা যাবে।
4. Vocabulary PDF — নির্বাচিত শব্দ অথবা সব শব্দ Print Preview-তে খুলবে; Print dialog-এ Save as PDF বেছে নাও।
5. Notes PDF — সব Notes একইভাবে PDF হিসেবে Save/Print করা যাবে।

নিউজপেপার ব্যবহারের গুরুত্বপূর্ণ নোট
----------------------------------
- প্রথম আলোর অফিসিয়াল e-paper: https://epaper.prothomalo.com/
- প্রথম আলোর FAQ অনুযায়ী নিবন্ধন বাধ্যতামূলক; প্রতিদিনের বিজ্ঞাপনসহ সংস্করণ বিনামূল্যে পড়া যায়; পুরোনো আর্কাইভের জন্য সাবস্ক্রিপশন প্রয়োজন হতে পারে।
- The Daily Star Opinion: https://www.thedailystar.net/opinion
- কোনো প্রকাশক iframe embedding ব্লক করলে “অফিসিয়াল পেজ পড়ো” লিংক ব্যবহার করো। প্রকাশকের login, paywall, cookie বা security controls bypass করা হয় না।
- পত্রিকার কপিরাইটযুক্ত সম্পূর্ণ লেখা, ছবি বা PDF তোমার Study Desk-এর server-এ কপি করা হয় না। শুধু official reader এবং তুমি নিজে সংগ্রহ করা vocabulary/নিজস্ব notes সংরক্ষণ করা হয়।
- Newspaper থেকে শব্দ সংগ্রহের জন্য নির্বাচিত শব্দ নিজে copy/paste করে Word + নিজের meaning লিখবে। Cross-origin newspaper iframe থেকে স্বয়ংক্রিয়ভাবে লেখা scrape করা হয় না।

Negative marking formula
------------------------
Net Score = (Correct × Positive Mark) − (Wrong Attempted × Negative Mark) − (Unanswered × Unanswered Deduction)
Default: +1, -0.25, 0. Settings নিজের মতো পরিবর্তন করতে পারো।

Publish / update
----------------
এই Cloudflare_Upload ফোল্ডারের সব ফাইল একসঙ্গে Cloudflare Pages-এ upload করো। Direct Upload project হলে নতুন ZIP/folder আবার Direct Upload দিয়ে নতুন deployment করতে হবে।

Cloudflare Pages Root Upload:
- index.html
- manifest.webmanifest
- sw.js
- _headers
- _redirects
- icons/

পূর্বের ডেটা:
- একই HTTPS URL ও একই Browser Profile ব্যবহার করলে IndexedDB data থাকবে।
- Backup Export করে রাখো। নতুন version-এ গিয়ে data missing দেখলে Backup Restore করো।

Print to PDF
------------
Vocabulary → নির্বাচিত PDF / সব শব্দ PDF অথবা Notes → নোট PDF বানাও। নতুন Print Preview tab খুলবে। Browser Print dialog-এ Destination → Save as PDF নির্বাচন করে Save করো।

Test notes
----------
- HTML/JavaScript syntax validation run করতে হবে।
- MCQ marking calculation unit tests: +1/-0.25/0; 8 correct, 2 wrong, 0 blank = 7.50/10.
- Newspaper iframe browser security-এর কারণে blocked হতে পারে; official page link fallback আছে।
