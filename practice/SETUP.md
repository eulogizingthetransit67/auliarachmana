# Setting up Practice Aman(n)zing.ly

You do this once. It has two parts: a Google Sheet that marks tests and keeps your logs, and a website your students open.

**Keep the `auliarachmana` repository private.** It contains the answer key. The website goes in a separate public repository that has no answers in it.

## Part 1: your Google Sheet

1. Open [sheets.new](https://sheets.new) and name the file, for example "Practice Amannzing.ly logs".
2. In the menu, choose **Extensions > Apps Script**. A code editor opens.
3. Delete what is there. Open [`dist/PracticeAmannzingly.gs`](dist/PracticeAmannzingly.gs), copy all of it (use GitHub's copy button at the top right of the file), and paste it in the editor. Press the save icon.
4. In the toolbar, choose **setup** in the function list and press **Run**.
5. Google asks for permission. Choose your account. Google then warns that it has not verified the app, because you made this script yourself. Choose **Advanced**, then **Go to … (unsafe)**, then **Allow**.
6. Go back to the Sheet. It now has five tabs. Your teacher passcode is on the **Settings** tab.
7. In the code editor, choose **Deploy > New deployment**. Press the gear and choose **Web app**. Set:
   - **Execute as:** Me
   - **Who has access:** Anyone
8. Press **Deploy** and copy the **Web app URL**. It ends in `/exec`.

To check it, open that URL in your browser. You should see `"The practice backend is running."`

## Part 2: the website

1. Create a **public** GitHub repository, for example `practice-amannzingly`.
2. Put everything from the `practice/site` folder in it.
3. In `config.js`, paste your Web app URL between the quotes after `api:`.
4. In the new repository, open **Settings > Pages**. Under **Branch**, choose `main` and press **Save**.

After a minute or two, your website is at `https://YOUR-USERNAME.github.io/practice-amannzingly/`. Your tutor page is the same address with `?teacher=1` at the end.

Claude can do steps 2 and 3 for you once the repository exists and you have the Web app URL.

## Using it

- **New test:** tick lessons (or, for SAT, single skills under a lesson), check the questions, choose the group, and press **Create the link**. Send the link or the QR code to the class. **Link and QR** on the Tests page shows them again, saves the QR code as a picture, and shows it on the full screen.
- **Tests:** see who has sent answers and which questions were hardest. Close a test, or open it again. If you chose a closing date, it shows under the title. Press the title, then **Edit**, to change it.
- **Students:** every student's log. Rename, merge, separate, remove, restore or delete.

### Reports to download

- **Slides for one test:** open a student, press **Answers** on a test, then **Download slides**. You get a PowerPoint file you can edit. It includes the time taken and the difficulty of each question.
- **Progress report over several tests:** open a student and press **Progress report (PDF)**. Tick the tests to include. SAT and IELTS reports have an English part and an Indonesian part.

Both files are made in your browser when you press the button. No copy is kept online, so there is nothing to delete later except the file in your own downloads.

### Questions a class already had

Under **New test**, choose the class as well as the lessons. Questions that class already had are marked **Given to …**, are not picked for the new test, and each lesson shows how many are new. Untick **Leave out questions they already had** to allow repeats. A question counts as given when you make a test with it for that class. If you delete a test that nobody sent, its questions count as new again.

### The special tag "67"

Questions with the **67** tag (the brain rot set for SAT Reading and Writing, IELTS Reading and IELTS Writing) stay out of new tests until you ask for them. Under **New test**, use the **Tagged questions** box: *Leave out 67* (the normal setting), *Show all questions*, or *Only 67*. Students see a small 67 badge on them. To tag a question yourself, start its text with `[[tag:67]]`. The writing tasks in this set have marking notes that only you see.

If you already added this set with **Questions > Import questions**, your own copies stay and the built-in ones step aside, so nothing appears twice.

### Difficulty tags

The **Difficulty** tab compares each question's tag with how many students got it right, counting only each student's first answer. Easier means 70% or more are right, Medium 40–69%, and Harder under 40%. When at least 5 students have answered and the difference is clear, it suggests a new tag. Press **Change** or **Keep**. Your decisions are listed below and stored in the **Difficulty** tab of your Google Sheet, and you can undo a change. New tags count in tests and reports from then on; scores do not change.

### Email alerts

The script can email you each time a student finishes a test, with their name, class, score and what to improve.

1. In Apps Script, choose **turnOnEmails** in the function list and press **Run**. Allow access. A test email arrives.
2. If you have just pasted new code, choose **Deploy > Manage deployments**, press the pencil, choose **New version**, then **Deploy**. Do step 1 first, so that the new version already has permission.

Turn alerts off, or change the address, under **Tests > Email alerts**. A normal Google account can send about 100 emails a day. If the limit is reached, results are still saved and the Tests page tells you.

### Short links

Open **Tests** and press **Link and QR** on a test. Type a name and press **Make short link**. You get a link such as `is.gd/kckp_xi1` that opens the test directly, and Copy, WhatsApp and the QR picture use it from then on. The QR code itself always holds the full link, so it works even if the shortener is down.

- Links are made by [is.gd](https://is.gd), which is free and needs no account. It only receives the address of the test. A name cannot be changed or deleted once it is made, so choose it with care.
- If your network or an ad blocker stops is.gd, open **Use TinyURL instead** and press **Make it on TinyURL**. A new tab shows the link. Come back and press **Use this link**.
- The browser remembers the short link of each test on that device. On another device, make it again with the same name and you get the same link.
- **Make a short link for the website** gives one link for all tests. Students open it and type the test code. This one is saved in your Google Sheet.

### How names are stored

Two results go to the same student when the name and the group both match. Capital letters, extra spaces and full stops do not matter. "Alif" in XI IPA 1 and "Alif" in XI IPA 2 are two students.

| Situation | What to do |
|---|---|
| "Alif" and "Alif Rahman" are one person | **Merge**. Later tests under either name go to the same log. |
| Two different Alifs are in one class | Open Alif, tick the tests that belong to the other one, press **Separate**, and give that student a name such as "Alif B". Ask them to type that name from then on. |
| A test result should not count | Open the result and press **Remove this test**. |
| A student has left | **Remove**. You can restore them, or delete them for good. |
| You no longer need a class | On **Students**, press **Classes**, then **Remove** next to the class. Its students and results stay in your Sheet, and you can put it back or delete it for good. |

### Your Google Sheet

You can read, filter and chart the tabs as you like. **Attempts** has one row for each test sent, and **Responses** has one row for each answer. Do not rename the tabs or move their columns. To change a name, use the tutor page so that both tabs stay in step.

## Adding and changing questions

On the tutor page, open **Questions** and press **Add a question**. You can write multiple choice, number, and word or phrase questions, and essay tasks for IELTS Writing. You can also make new lessons, new skills and new reading passages. The question joins the pool as soon as you save it.

- **Pictures:** click where the picture should go, then press **Picture** or paste a screenshot. This works in questions, options, explanations and reading passages. Pictures are stored in the **Pictures** tab.
- **To correct a built-in question:** tick its lesson under **New test**, open the question and press **Edit**. Your version takes its place.
- **If you change an answer after students have sent a test,** their score stays the same and they still see the version they answered. Students who open the test later get the new version.
- **Removing a question** takes it out of the pool only. Tests and results that already have it do not change, and you can put it back.

Your questions are stored in the **Questions**, **Passages** and **Pictures** tabs of your Google Sheet. Change them on the tutor page, not in the Sheet.

## Updating the code in your Google Sheet

Do this only when there is a new version of `dist/PracticeAmannzingly.gs`. Your tests, students, results and own questions stay as they are.

1. Open your Google Sheet, then **Extensions > Apps Script**.
2. Select all of the old code, delete it, paste the new file, and save.
3. Choose **Deploy > Manage deployments** and press the pencil.
4. Under **Version**, choose **New version**, then press **Deploy**. Do not choose *New deployment*: that would change the address.

The built-in questions are in `practice/bank`, one file for each subject. When you add to them, add at the **end** of a lesson, because tests refer to these questions by position. Then run `node practice/tools/build.mjs`, which checks every question and rebuilds the file in `dist`.

## For developers

- `node practice/tools/dev-server.mjs` opens the whole app with sample data. Nothing is saved.
- `node --test practice/tools/test.mjs` runs the backend tests.
