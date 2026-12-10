import AboutMe from './components/pages/AboutMe.vue';
import Experiences from './components/pages/Experiences.vue';
import Projects from './components/pages/Projects.vue';
import Contact from './components/pages/Contact.vue';
import LastUpdated from './components/pages/LastUpdated.vue';

import aboutMe from './data/about-me.json';
import experiences from './data/experiences.json';
import projects from './data/projects.json';
import contact from './data/contact.json';
import lastUpdated from './data/last-updated.json';

// Listing order. git pull also measures each file's data for its insertion count.
const FILES = [
  { name: 'about_me.md', component: AboutMe, data: aboutMe },
  { name: 'experiences.json', component: Experiences, data: experiences },
  { name: 'projects.ipynb', component: Projects, data: projects },
  { name: 'contact.txt', component: Contact, data: contact },
  { name: 'last_updated.log', component: LastUpdated, data: lastUpdated }
];

export function getFile(name) {
  return FILES.find((file) => file.name === name);
}

export function fileNames() {
  return FILES.map((file) => file.name);
}
