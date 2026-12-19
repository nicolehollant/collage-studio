# Collage Studio — Usage Guide

## 1. Creating a project

1. Open Collage Studio in your browser
2. Use the canvas to create and arrange your design
3. Drag and drop images onto the canvas, or upload them by clicking the "+" icon next to "Assets" in the left sidebar
4. Click to select elements on the canvas or in the "Layers" section of the left sidebar and edit their properties on the panel on the right
5. Add and switch between breakpoints on the top toolbar. You can edit breakpoint properties in the properties panel on the right
6. Zoom in/out with your trackpad (normal mouse users... you probably can figure something out?) or the magnifying glass buttons on the top of the properties panel. If you get lost, theres a button to fit to screen 😊
7. Your project is automatically saved in your browser

## 2. Saving and opening projects

> Accessed from the dropdown menu on the top of the left sidebar, next to the name of your project

Save your project as a JSON file with the "Save" option from this dropdown menu

To continue working on a saved project select "Open" from the dropdown and select your saved JSON file

**Note:** you can't load the output of "Export ZIP" into Collage Studio

**Other Note:** Automatic saving is browser-specific. Export a JSON backup if you want to keep a portable copy of your work

## 3. Exporting your website

> Accessed from the dropdown menu on the top of the left sidebar, next to the name of your project

When you're ready to publish, select "Export ZIP" from this dropdown menu, and extract the downloaded ZIP file on your computer. This folder contains your generated HTML pages and image assets (and a README file with small notes on how to host it). These are the files you'll upload to your hosting provider

The exported website is static, meaning you don't need a server, database, or backend to host it

## 4. Hosting your exported website

These are a few easy options to host your exported project! There are definitely more than this, but these are ezpz

### Option A: Netlify (really easy!!)

1. Visit [Netlify](https://www.netlify.com/)
2. Sign in or create a free account and open the Netlify dashboard
3. Select "Add new project" (or whatever) and drag/drop the extracted export folder into the upload area
4. Netlify will upload your files and provide a public website URL

### Option B: GitHub Pages

1. Create a new repository on [GitHub](https://github.com/)
2. Upload the extracted export files to the repository's root directory
3. Open the repository's "Settings" and navigate to "Pages"
4. Under the build and deployment settings, select "Deploy from a branch"
5. Select your main branch and the root folder, then save
6. GitHub will publish your website and provide a URL

## 5. Updating your website

Whenever you make changes in Collage Studio:

1. Export a new ZIP file and unzip the folder
2. Upload the updated files to your hosting provider

## Tips

- Keep a JSON project backup so you can return to editing later
- Make sure you upload the entire exported folder, including its assets
- Changes may take a few moments to propogate after you re-upload
- You can use a custom domain with providers like Netlify and GitHub Pages
