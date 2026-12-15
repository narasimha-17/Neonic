/* The logo files in src/assets/logos, by service id. Small ones are built into the page; none is fetched from another site. */
const files = import.meta.glob('../assets/logos/*.svg', { eager: true, query: '?url', import: 'default' });

export const logoUrl = (id) => files[`../assets/logos/${id}.svg`];
