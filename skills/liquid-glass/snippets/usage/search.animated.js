// The search looks in each layer as you type; a layer's items can also come from a function.
LiquidGlass.search(document.getElementById('find'), {
  layers: [
    {
      value: 'apps',
      label: 'Apps',
      items: [
        { value: 'notes', label: 'Notes' },
        { value: 'music', label: 'Music' },
        { value: 'photos', label: 'Photos' },
      ],
    },
    {
      value: 'people',
      label: 'People',
      items: [
        { value: 'ada', label: 'Ada Lovelace' },
        { value: 'alan', label: 'Alan Turing' },
      ],
    },
  ],
  onAction: (item, layer) => { location.hash = layer.value + '/' + item.value; },
});
