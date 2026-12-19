<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() => [
  {
    label: 'Return to Editor',
    to: '/',
    active: route.path === '/',
    replace: true,
  },
])
</script>

<template>
  <UApp class="">
    <UHeader>
      <template #title>
        <AppLogo></AppLogo>
      </template>

      <UNavigationMenu :items="items" />

      <template #right>
        <UColorModeButton />

        <UTooltip text="Open on GitHub" :kbds="['meta', 'G']">
          <UButton
            color="neutral"
            variant="ghost"
            to="https://github.com/nicolehollant/collage-studio"
            target="_blank"
            icon="i-simple-icons-github"
            aria-label="GitHub"
          />
        </UTooltip>
      </template>
    </UHeader>
    <UMain>
      <UContainer class="py-12">
        <article class="prose dark:prose-invert mx-auto lg:prose-lg">
          <h1 id="collage-studio-usage-guide">Usage Guide</h1>
          <h2 id="1-creating-a-project">1. Creating a project</h2>
          <ol>
            <li>Open Collage Studio in your browser (you did it :D)</li>
            <li>Use the canvas to create and arrange your design</li>
            <li>
              Drag and drop images onto the canvas, or upload them by clicking the &quot;+&quot;
              icon next to &quot;Assets&quot; in the left sidebar
            </li>
            <li>
              Click to select elements on the canvas or in the &quot;Layers&quot; section of the
              left sidebar and edit their properties on the panel on the right
            </li>
            <li>
              Add and switch between breakpoints on the top toolbar. You can edit breakpoint
              properties in the properties panel on the right
            </li>
            <li>
              Zoom in/out with your trackpad (normal mouse users... you probably can figure
              something out?) or the magnifying glass buttons on the top of the properties panel. If
              you get lost, theres a button to fit to screen 😊
            </li>
            <li>Your project is automatically saved in your browser</li>
          </ol>
          <h2 id="2-saving-and-opening-projects">2. Saving and opening projects</h2>
          <blockquote>
            <p>
              Accessed from the dropdown menu on the top of the left sidebar, next to the name of
              your project
            </p>
          </blockquote>
          <p>
            Save your project as a JSON file with the &quot;Save&quot; option from this dropdown
            menu
          </p>
          <p>
            To continue working on a saved project select &quot;Open&quot; from the dropdown and
            select your saved JSON file
          </p>
          <p>
            <strong>Note:</strong>
            you can&#39;t load the output of &quot;Export ZIP&quot; into Collage Studio
          </p>
          <p>
            <strong>Other Note:</strong>
            Automatic saving is browser-specific. Export a JSON backup if you want to keep a
            portable copy of your work
          </p>
          <h2 id="3-exporting-your-website">3. Exporting your website</h2>
          <blockquote>
            <p>
              Accessed from the dropdown menu on the top of the left sidebar, next to the name of
              your project
            </p>
          </blockquote>
          <p>
            When you&#39;re ready to publish, select &quot;Export ZIP&quot; from this dropdown menu,
            and extract the downloaded ZIP file on your computer. This folder contains your
            generated HTML pages and image assets (and a README file with small notes on how to host
            it). These are the files you&#39;ll upload to your hosting provider
          </p>
          <p>
            The exported website is static, meaning you don&#39;t need a server, database, or
            backend to host it
          </p>
          <h2 id="4-hosting-your-exported-website">4. Hosting your exported website</h2>
          <p>
            These are a few easy options to host your exported project! There are definitely more
            than this, but these are ezpz
          </p>
          <h3 id="option-a-netlify-really-easy-">Option A: Netlify (really easy!!)</h3>
          <ol>
            <li>
              Visit
              <a href="https://www.netlify.com/">Netlify</a>
            </li>
            <li>Sign in or create a free account and open the Netlify dashboard</li>
            <li>
              Select &quot;Add new project&quot; (or whatever) and drag/drop the extracted export
              folder into the upload area
            </li>
            <li>Netlify will upload your files and provide a public website URL</li>
          </ol>
          <h3 id="option-b-github-pages">Option B: GitHub Pages</h3>
          <ol>
            <li>
              Create a new repository on
              <a href="https://github.com/">GitHub</a>
            </li>
            <li>Upload the extracted export files to the repository&#39;s root directory</li>
            <li>
              Open the repository&#39;s &quot;Settings&quot; and navigate to &quot;Pages&quot;
            </li>
            <li>
              Under the build and deployment settings, select &quot;Deploy from a branch&quot;
            </li>
            <li>Select your main branch and the root folder, then save</li>
            <li>GitHub will publish your website and provide a URL</li>
          </ol>
          <h2 id="5-updating-your-website">5. Updating your website</h2>
          <p>Whenever you make changes in Collage Studio:</p>
          <ol>
            <li>Export a new ZIP file and unzip the folder</li>
            <li>Upload the updated files to your hosting provider</li>
          </ol>
          <h2 id="tips">Tips</h2>
          <ul>
            <li>Keep a JSON project backup so you can return to editing later</li>
            <li>Make sure you upload the entire exported folder, including its assets</li>
            <li>Changes may take a few moments to propogate after you re-upload</li>
            <li>You can use a custom domain with providers like Netlify and GitHub Pages</li>
          </ul>
        </article>
      </UContainer>
    </UMain>
  </UApp>
</template>
