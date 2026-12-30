/* mini actions: the little things divya and the visitor can do around the apartment.
   pose = which sprites to show (rendered in blender, see POSES in build_apartment.py)
   divya / guest = where each of them does it, in metres on the floor. z = how high up. flat = lying down, drawn on top of the bed
   from = where to stand before and after (for things you can't walk through, like the chair and the bed) */
export const ACTIONS = {
  desk: { pose: 'desk', label: 'sit at the desk', doing: 'working', divya: [1.95, 4.1], guest: [1.95, 4.1], from: [2.4, 4.3], watch: [2.7, 3.3], one: true },
  read: { pose: 'read', label: 'read a book', doing: 'reading', divya: [5.88, 2.44], guest: [6.8, 2.9], watch: [5.1, 3.3], bias: .5 },
  sleep: { pose: 'sleep', label: 'lie down', doing: 'napping', divya: [1.25, 12.38], guest: [1.25, 13.12], z: .26, flat: true, from: [2.7, 11.6], watch: [2.9, 11.75] },
  dance: { pose: 'dance', label: 'dance', doing: 'dancing', divya: [1.05, 10.3], guest: [1.75, 9.55], watch: [1.75, 9.55] },
  yoga: { pose: 'yoga', label: 'stretch', doing: 'stretching', divya: [2.45, 8.0], guest: [3.05, 9.05], watch: [3.05, 9.05], bias: .5 },
  coffee: { pose: 'mug', label: 'ask for a coffee', doing: 'having coffee', divya: [1.75, .8], guest: [1.4, 1.9], watch: [1.4, 1.9], make: [1.75, .8] },
  // places divya only stands at on the tour
  map: { divya: [2.5, .8], watch: [1.9, 1.7] },
  closet: { divya: [6.5, 5.95], watch: [7.5, 6.1] },
};
// which action you can do next to which object
export const SPOT_ACTION = { laptop: 'desk', product: 'desk', coffee: 'coffee', books: 'read', cork: 'read', dance: 'dance', yoga: 'yoga', bed: 'sleep' };
// what divya gets up to when nobody's talking to her
export const DAILY = ['coffee', 'desk', 'dance', 'read', 'yoga', 'sleep'];
