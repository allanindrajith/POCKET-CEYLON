import picks from './districtPicks.json' with { type: 'json' }
export const pickIds = new Set(Object.values(picks).flat())
// Editorial prompts for the four featured places in each district.
export const districtIntro = {
  Ampara:
    'Compare the view over the lake with the sand hills at Pottuvil. Leave room for an unhurried stop on the Panama coast.',
  Anuradhapura:
    'Start with a museum for context, then look for traces of the ancient city in the stonework at Vessagiriya.',
  Badulla:
    'Follow the curve of the railway at Demodara from the viewpoint. For the rest of the day, choose a waterfall or a mountain view.',
  Batticaloa:
    'Pair a museum in Kattankudy with a walk on the beach, or spend an afternoon taking in Gandhi Park.',
  Colombo:
    'Look for contrasts between the bustle of Pettah, the old Parliament exterior and the broad paths of Viharamahadevi Park.',
  Galle:
    'Explore the old warehouse and the bastions from the fort walls. Compare the different angles they give you on the town.',
  Gampaha:
    'Choose between a botanical garden and a railway museum, then check how far the route runs to the coast.',
  Hambantota:
    'Combine a stretch of beach with an old tower or fort. The four stops are spread out, so check the drive before choosing.',
  Jaffna:
    'Explore the museum and the small stupas around Kantharodai. For a coastal detour, look towards Sakkotei Cape.',
  Kalutara:
    'Pick a stretch of coast or head inland towards a waterfall. Allow separate time for the final approach on foot.',
  Kandy:
    'Look at the city from Arthur’s Seat, then compare the museum collections close to the temple grounds.',
  Kegalle:
    'The waterfalls, suspension bridge and temple offer different ways to spend a day in the hills. Check local access first.',
  Kilinochchi:
    'Explore the market or the temple. For the old fort sites, check which remains are visible from public paths.',
  Kurunegala:
    'Pair the ruins at Panduwasnura with a viewpoint or a stop by the falls. Check the route between them first.',
  Mannar:
    'Watch how the coast changes from Keeri Beach towards the islands. Leave time to find the old lighthouse and baobab tree.',
  Matale:
    'Look beyond Lion Rock. Explore the museum or trace an older chapter of local history at the burial site.',
  Matara:
    'Follow the coast from Madiha to Dondra Point. For a different landscape, plan a separate visit to Hathmale Ella.',
  Monaragala:
    'Compare the scale of the stupa and the carved figures at Maligawila and Dambegoda. Allow time to walk between viewing points.',
  Mullaitivu:
    'Explore the local market or a temple. At the tsunami memorial, give visitors space and ask before taking photographs.',
  'Nuwara Eliya':
    'Choose a view from Single Tree Hill or plan a visit to a waterfall. Check the distance from the road to the viewpoint.',
  Polonnaruwa:
    'Use the museum to get your bearings before exploring the Quadrangle. Compare the carved entrances as you go.',
  Puttalam:
    'Choose a visit to the coast or explore the district’s different places of worship. Dress for the stop you plan to make.',
  Ratnapura:
    'Choose one waterfall or a viewpoint such as Baker’s Bend. Check local access before planning the approach.',
  Trincomalee: 'Take in the headland near Ravana’s Cut, or use the map to plan a quieter stop on the coast.',
  Vavuniya:
    'Explore the town through the museum and public library, or plan a separate visit to the ancient temple.',
}
