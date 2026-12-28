<picture><source media="(prefers-color-scheme: dark)" srcset="brand/femi-logo-on-dark.svg"><img src="brand/femi-logo.svg" width="360" alt="Femi reading buddy"></picture>

# Femi reading buddy

**The app: https://femi-study-v6dh.vercel.app**

A study app for a nursing student. She opens a link, makes an account and puts Femi on her home screen. Femi turns her notes, slides, photos and lecture recordings into short lessons with pictures and audio, games, and marked theory practice.

Think of it as a school. `app/` is the building, **Supabase** is the locked store room where each student has a private locker, **Google Gemini** is the teacher who works for free, and **Vercel** is the street address people visit.

## Putting it online

1. Open https://vercel.com/new, press **Import** next to `femi-study`, then **Deploy**. The settings are already in `vercel.json`. If the repository is not in the list, press **Adjust GitHub App Permissions**.
2. Every change on `main` goes online by itself. Installed apps update themselves the next time they are opened.

## The two secrets

Both go on https://supabase.com/dashboard/project/bvungdxbwgvhjsdqpidh/functions/secrets and nowhere else. Never put them in this folder, on GitHub or in a chat.

| Key | Value | Without it |
| --- | --- | --- |
| `GEMINI_API_KEY` | A free key from https://aistudio.google.com/apikey | Starter lessons, games, audio and self-marking work. Building lessons, marking, chat and listening do not. |
| `GMAIL_LOGIN` | Your Gmail address, a space, then the 16 letters from https://myaccount.google.com/apppasswords | Everything works, but a forgotten password cannot be reset by email. |

The Gemini key you saved is under the name `femi-study`. That works, because Femi knows a Gemini key by its shape. If you ever make a new key, save it as `GEMINI_API_KEY`, which is looked at first.

**Changed a secret? Check both here:** https://bvungdxbwgvhjsdqpidh.supabase.co/functions/v1/account?check&forceFunctionRegion=us-east-1. It says WORKING or what is wrong, and never shows the values. It can run 12 times a day.

If you leave the Gemini key on the free plan with no card, it cannot charge you. The free plan has daily limits, and Google sets them. Femi asks the best free model first. If it is used up, or keeps her waiting, he moves to the next one. The limits start again at about 9 in the morning, Nigerian time.

On the free plan Google may use what is sent to improve its products, so nobody should add patient names. Google's terms also say the app is for people aged 18 and over.

## If she forgets her password and `GMAIL_LOGIN` is not set

Add `GMAIL_LOGIN`, then she can press **I forgot my password** in the app.

The 16 letters are a Google *app password*. They are not your normal Gmail password, and not the Gemini key. To make one, turn on 2-Step Verification in your Google account, open https://myaccount.google.com/apppasswords, type a name such as Femi, and press **Create**.

## Good to know

- **Every lesson gets a second look.** After writing a lesson and its games, Femi compares each line with her notes, puts right what does not match and takes out game cards that are wrong. It catches a lot, but not everything, so her notes and lecturers still have the last word.
- **Her files stay on her phone.** Lessons, progress and pictures inside lessons are saved to her account. PDFs and recordings are not, so a new phone needs them added again only if she wants more lessons from them.
- **A quiet week pauses the database.** Supabase pauses a free project after a week with no activity. Nothing is lost, and starter lessons still open, but nothing saves online until you press **Restore** in the Supabase dashboard.
- **Free plan limits:** Supabase gives 500 MB of database and 1 GB of files, on at most 2 projects.
- **Not for sale.** Most pictures are adapted from OpenStax and are licensed for non-commercial use only. Vercel's free plan is also for personal use.
- **This repository can be public.** There are no secrets in it. The address and key in `app/js/config.js` are meant to be seen.
- **You run it, so you can open the database.** The privacy page in the app says so.

## What is in the folder

| Part | What it is |
| --- | --- |
| `app/` | The whole app. Plain files, nothing to install |
| `app/content`, `app/img`, `app/audio` | The 35 starter chapters, their pictures and recordings |
| `brand/` | The logo and icon, for flyers, posts and anywhere else you need them |
| `app/icons` | The icons phones and browsers use, all made from the same drawing |
| `app/js/config.js` | Where accounts live, and a contact email for the privacy page |
| `app/js/cloud.js` | Accounts, saving online, and asking Femi's brain |
| `app/js/gate.js` | Sign-in, installing, her account and the privacy page |
| `app/js/add.js`, `read.js`, `cut.js` | Opening files, building lessons, cutting up recordings |
| `app/js/lesson.js`, `games.js`, `theory.js`, `talk.js` | Lessons, games, marking and chat |
| `supabase/schema.sql` | The database and the locks on it |
| `supabase/functions/account` | Makes accounts and emails password codes |
| `supabase/functions/brain` | Talks to Gemini. Daily limits are the numbers at the top |
| `build.mjs` | Tells installed apps there is a new version. Vercel runs it |

Changes in `app/` go live when they reach GitHub. Changes in `supabase/functions/` have to be deployed to Supabase again.

## Credits

Starter lessons are written in new words from Langman's Medical Embryology and BD Chaurasia's Human Anatomy, with page references. Most pictures are adapted from *Anatomy and Physiology 2e* by OpenStax, Rice University, under CC BY-NC-SA 4.0 (https://creativecommons.org/licenses/by-nc-sa/4.0/). Some were trimmed or had labels corrected, and the adapted pictures carry the same licence. The font is Lexend, under the Open Font License (`app/fonts/LICENSE.txt`). Code by other people is listed in `app/lib/LICENSES.txt`.
