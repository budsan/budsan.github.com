// The two US license plate decks, built from the data in placas-data.js.
// They share cards and images; only the picture of the question differs.
(function () {
  const image = (folder, id) => `img/plates/${folder}/${id}.webp`;

  function variant(v, folder) {
    return {
      id: v.id,
      q: { img: image(folder, v.id), alt: 'License plate' },
      explain: [
        ...(v.label ? [{ type: 'text', text: v.label }] : []),
        { type: 'img', src: image('orig', v.id), alt: 'The original plate', credit: v.credit },
      ],
    };
  }

  const blurred = (card) => card.variants.map((v) => variant(v, 'blur'));

  // a state with no name-free image yet shows its primary plate blurred meanwhile
  function nameFree(card) {
    const found = card.variants.filter((v) => v.hasNl).map((v) => variant(v, 'nl'));
    return found.length ? found : [variant(card.variants[0], 'blur')];
  }

  function register(id, title, description, variantsOf) {
    globalThis.Repaso.catalog.registerDeck({
      id,
      title,
      lang: 'en',
      description,
      cards: globalThis.Repaso.placas.map((card) => ({ ...card, variants: variantsOf(card) })),
    });
  }

  register('placas-sin-nombre', 'Placas sin nombre',
    'Reconoce el estado por su matrícula, sin el nombre.', nameFree);
  register('placas-borrosas', 'Placas borrosas',
    'Reconoce el estado por una matrícula desenfocada.', blurred);
})();
