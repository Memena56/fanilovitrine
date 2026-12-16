import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-about',
  imports: [CommonModule, RouterModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css'
})
export class AboutComponent {
  readonly sections = [
    { link: ['tantara'], title: "Tantaran'ny fikambanana", text: "Fantaro ny niandohana sy ny tantaran'ny Fanilon'I Madagasikara.", icon: 'ti-history', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760794153/3c1cfaa5-ad44-484f-918e-8a6473df5559_p89zcn.png' },
    { link: ['mpitondra'], title: 'Aomonie sy Filoha Iombonana nifandimby', text: "Hijery ireo Pretra Aomonie sy Filoha Iombonana nifandimby tato amin'ny Fanilon'I Madagasikara.", icon: 'ti-users', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760788835/IMG_4197_rn0iku.jpg' },
    { link: ['aim-panahy'], title: "Lovam-panahin'ny Fikambanana", text: "Mianara momba ny aim-panahin'ny Fikambanana, ny asa sy ezaka ilozohany sy ny mampiavaka azy manokana.", icon: 'ti-flame', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1759500577/215_1359_t7dznk.jpg' },
    { link: ['rafitra'], title: 'Rafitra sy Mpikambana', text: 'Jereo ny rafitry ny fikambanana sy ireo mpikambana beazina ao.', icon: 'ti-sitemap', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760789570/Organigramme_j2hyjt.png', contain: true },
    { link: ['diosezy'], title: "Diosezy misy Fanilon'i Madagasikara", text: 'Fantaro ireo diosezy samihafa misy Fanilo manerana an’i Madagasikara.', icon: 'ti-map-pin', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1760792859/Andohalo-Cathedral-in-Antananarivo-Madagascar_osl9t7.webp' },
    { link: ['/lahasa'], title: "Lahasan'ny Fikambanana", text: 'Fantaro ny asa sy hetsika ataon’ny Fanilon’i Madagasikara.', icon: 'ti-briefcase', image: 'https://res.cloudinary.com/daouxsiw3/image/upload/v1759500726/IMG_0174_-_Copie_zl9uzv.jpg' },
  ];

  /** Bento layout on computers: tile 1 is big, tiles 2-3 stack beside it, 4-6 share the row below. */
  tileSize(i: number): string {
    const sizes = [
      'sm:col-span-2 lg:col-span-2 lg:row-span-2', // Tantara
      'lg:col-span-2',                             // Aomonie sy Filoha
      'lg:col-span-2',                             // Lovam-panahy
      'lg:col-span-1',                             // Rafitra (organigramme)
      'lg:col-span-2',                             // Diosezy
      'sm:col-span-2 lg:col-span-1',               // Lahasa
    ];
    return sizes[i] ?? '';
  }
}
