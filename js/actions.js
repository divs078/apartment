/* mini actions: the little things divya and the visitor can do around the apartment.
   pose = which sprites to show (rendered in blender, see POSES in build_apartment.py)
   divya / guest = where each of them does it, in metres on the floor. z = how high up. flat = lying down, drawn on top of the bed
   from = where to stand before and after (for things you can't walk through, like the chair and the bed). one = only room for one person */
export const ACTIONS = {
  desk: { pose: 'desk', label: 'sit at the desk', doing: 'working', divya: [1.95, 4.1], guest: [1.95, 4.1], from: [2.4, 4.3], watch: [2.7, 3.3], one: true },
  read: { pose: 'read', label: 'sit in the bean bag', doing: 'reading', divya: [7.72, 4.07], guest: [7.72, 4.07], from: [6.6, 3.9], watch: [6.3, 4.1], bias: .6, one: true },
  keys: { pose: 'keys', label: 'play the keyboard', doing: 'playing the keyboard', divya: [5.98, 9.5], guest: [5.98, 9.5], from: [6.4, 9.5], watch: [6.9, 8.7], one: true },
  sleep: { pose: 'sleep', label: 'lie down', doing: 'napping', divya: [1.25, 12.38], guest: [1.25, 13.12], z: .26, flat: true, from: [2.7, 11.6], watch: [2.9, 11.75] },
  dance: { pose: 'dance', label: 'dance', doing: 'dancing', divya: [1.05, 10.3], guest: [1.75, 9.55], watch: [1.75, 9.55] },
  yoga: { pose: 'yoga', label: 'stretch', doing: 'stretching', divya: [2.45, 8.0], guest: [3.05, 9.05], watch: [3.05, 9.05], bias: .5 },
  coffee: { pose: 'mug', label: 'ask for a coffee', doing: 'having coffee', divya: [1.75, .8], guest: [1.4, 1.9], watch: [1.4, 1.9], make: [1.75, .8] },
};
// which action you can do next to which object
export const SPOT_ACTION = { laptop: 'desk', product: 'desk', coffee: 'coffee', books: 'read', music: 'keys', dance: 'dance', yoga: 'yoga', bed: 'sleep' };
// what divya gets up to when nobody's talking to her
export const DAILY = ['coffee', 'keys', 'desk', 'dance', 'read', 'yoga', 'sleep'];
