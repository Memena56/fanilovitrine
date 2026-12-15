import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { Meta, Title } from '@angular/platform-browser';

/** The one public address of the site (no www). Google uses it to pick the site name. */
export const SITE_URL = 'https://fanilonimadagasikara.mg';
export const SITE_NAME = "Fanilon'I Madagasikara";
export const SITE_DESCRIPTION =
  "Fanilon'I Madagasikara — Fikambanam-panabeazana ho an'ny zazavavy katôlika, mampihatra ny foto-kevitra skotisma.";
export const SITE_IMAGE = `${SITE_URL}/assets/logofim.png`;

export interface PageSeo {
  /** Page title without the site name; omit for the home page. */
  title?: string;
  description?: string;
  /** Absolute or site-relative image URL. */
  image?: string;
  /** Path of the page, e.g. /vaovao/forum. Defaults to the current path. */
  path?: string;
  /** Keep private pages (login, dashboards) out of search results. */
  noindex?: boolean;
}

/**
 * Keeps the page title, description, canonical address and share tags
 * in step with the page being shown.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private doc = inject(DOCUMENT);

  set(page: PageSeo) {
    const base = (page.title || '').replace(/\s*-\s*Fanilon'I Madagasikara\s*$/i, '').trim();
    const fullTitle = base && base !== SITE_NAME ? `${base} - ${SITE_NAME}` : SITE_NAME;
    const description = this.clean(page.description) || SITE_DESCRIPTION;
    const path = (page.path ?? this.doc.location.pathname).split(/[?#]/)[0] || '/';
    const url = SITE_URL + (path === '/' ? '/' : path.replace(/\/+$/, ''));
    const image = this.absolute(page.image) || SITE_IMAGE;

    this.title.setTitle(fullTitle);
    this.meta.updateTag({ name: 'description', content: description });
    this.meta.updateTag({ name: 'robots', content: page.noindex ? 'noindex, nofollow' : 'index, follow' });
    this.meta.updateTag({ property: 'og:title', content: fullTitle });
    this.meta.updateTag({ property: 'og:description', content: description });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:image', content: image });
    this.meta.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.setCanonical(url);
  }

  private setCanonical(url: string) {
    let link = this.doc.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', url);
  }

  private absolute(src?: string): string {
    if (!src) return '';
    if (/^https?:\/\//i.test(src)) return src;
    return SITE_URL + (src.startsWith('/') ? src : '/' + src);
  }

  /** Strip HTML and squeeze to about 160 characters for search snippets. */
  private clean(text?: string): string {
    if (!text) return '';
    const plain = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return plain.length > 160 ? plain.slice(0, 157).replace(/\s+\S*$/, '') + '…' : plain;
  }
}
