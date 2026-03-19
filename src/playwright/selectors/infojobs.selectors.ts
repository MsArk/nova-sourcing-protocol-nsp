export const INFOJOBS_SELECTORS = {
  SEARCH_INPUT: 'input[aria-label="Buscar ofertas"]',
  SEARCH_BUTTON: 'button[type="submit"]',
  RESULT_ITEM: 'li.ij-List-item',
  RESULT_LINK: 'a.ij-OfferCardContent-description-title-link',
  NEXT_PAGE: 'button[aria-label="Siguiente"]',
  PROFILE: {
    TITLE: 'h1.ij-OfferCardContent-description-title',
    DESCRIPTION: 'div.ij-OfferCardContent-description-text',
    SKILLS: 'ul.ij-TagList li',
    LOCATION: 'span.ij-OfferCardContent-description-location',
  },
  EMPLOYER_LOGIN: {
    URL: 'https://www.infojobs.net/employer-login.xhtml',
    EMAIL_INPUT: '#email',
    PASSWORD_INPUT: '#id-password',
    SUBMIT_BUTTON: '#idSubmitButton',
  },
  CANDIDATE_SEARCH: {
    URL: 'https://www.infojobs.net/employer/candidate-search/index.xhtml',
    KEYWORD_INPUT: '#idKeyword',
    SEARCH_BUTTON: '#idSubmitButton',
    RESULT_LINK: 'a[id^="item_enlace_ver_cv_"]',
    PAGINATION_NEXT: 'a:has-text("Siguiente")',
  },
  CANDIDATE_PROFILE: {
    NAME: '#nombreCandidato',
    SHOW_CONTACT_BUTTON: '#showDataButton',
    EMAIL: '#email',
    PHONE: '#telefono',
    EXPERIENCE_SECTION: '.experiencia-laboral',
  }
};
