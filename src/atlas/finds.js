// Short prompts for close observation, offline. No live entry, conditions or opening-hours feed.
export const notes = {
  w397127869:
    'Frame the wooded slopes twice, once above the shoreline and once in the reflections. Ask about the final approach to Sembuwaththa before leaving the main road.',
  w1000695194:
    'A compact stop for architecture lovers. Ask about a house tour in advance, then look at the transition from a shaded interior to a sunlit courtyard.',
  w374793746:
    'Stand back on the public street and follow the repeated bays along the façade. Compare their proportions with the nearby Cargills building.',
  w139266202:
    'Bring binoculars for the wetland edge at Attidiya. Listen for a few minutes before scanning the reeds for movement. Confirm a permitted viewing point locally.',
  w1092014798:
    'Look for the narrow strip where open water gives way to vegetation. A quiet pause here makes a good contrast to Colombo’s busy streets.',
  w169822283:
    'Compare the sheltered water of Arugam Lagoon with the open surf of Arugam Bay. Use the map to trace the narrow strip of land between them.',
  w320728683:
    'Trace the channels around Pottuvil Lagoon on the map, then look for the same bends from an authorized shore viewpoint.',
  w318402035:
    'Pair this lagoon with Dickwella Beach. Listen to the contrast between the water here and the waves on the seaward side.',
  w23476769:
    'After walking the walls at Galle, switch to a quieter view of water. Watch how the lake narrows between the green banks.',
  w278865151:
    'Compare the profile of Dakkhiṇa Stupa with the dome of Ruwanwelisaya. Look for changes in the colour and texture of the exposed masonry.',
  w581207227:
    'Look at the circle of columns around the small dome. From a permitted path, see how their spacing changes as you walk around it.',
  w661097198:
    'Look for the subtle shifts from white to rose in the exposed quartz. The marker is on the rock. Allow separate time for a permitted approach.',
  n11096423467:
    'Find the tall, narrow outline of Dawson Tower against the hills at Kadugannawa. The map lists permit access. Check locally before planning a closer look.',
  n2343128711:
    'At Degaldoruwa, ask which parts of the cave temple visitors can see. Look for the way painted scenes follow the shape of the rock.',
  n8235674945:
    'Compare the outline of the bungalow ruins with the slope of the surrounding tea country. Check estate access before travelling.',
  w494233369:
    'Look from the waterfront towards the jetty and trace the line of boats against the lagoon. Leave working areas clear.',
  w128806486:
    'Use the lighthouse to orient yourself, then follow the line of the pier from the shore. Verify any access restrictions before the trip.',
  n12574102705:
    'Compare the outlines of the wetlands on the map. At a designated viewing area, scan the water margin with binoculars and wait for movement.',
  n10273218020:
    'Look at where the lower cascade spreads out below the drop. The upper fall has a separate pin and may require a different approach.',
  n10278270618:
    'Compare the upper cascade with Red Bridge Lower Fall. Check which viewpoints are open before setting out for either one.',
  w419417816:
    'Look for the repeating spans of Polgolla Barrage from a public viewpoint. Trace the waterway on the map to see how it curves past Kandy.',
  w278510573:
    'Add a short view of the reservoir to a day of waterfalls around Talawakelle. Look for the still water upstream from a permitted public viewpoint.',
  n4457426637:
    'Pause at the edge of the worship area and look up through the canopy. Give people making offerings space and check local customs before taking photographs.',
  w432326014:
    'Inside the garden, pick two contrasting trees. Compare the branch patterns, shade and bark, then look for their names on the labels.',
  n9158161790:
    'Look at the rock contours and the change in the colour of the water from an authorized viewpoint. This guide is for viewing the landscape only.',
  w1571198430:
    'Trace the length of Nandikadal on the map before you visit. Choose a public viewpoint and respect nearby communities and memorial spaces.',
}
export function observation(p) {
  if (p.edition !== 50) return ''
  if (!p.road)
    return 'The atlas has no connected road or walking path here. Explore the landscape in 3D and check local access and permits before planning a visit.'
  if (p.feature === 'dam')
    return 'Trace the water upstream on the map. Look for the contrast with the narrower channel below from an approved viewpoint. The marker does not grant access to the structure.'
  if (p.feature === 'pier')
    return 'Follow the outline of the jetty from a public shore viewpoint. Check access locally and keep working areas clear.'
  if (p.feature === 'wetland' || p.feature === 'water')
    return 'Look for reflections where the open water meets the vegetation. Confirm a public viewing point and take binoculars to observe the shoreline from a distance.'
  if (p.feature === 'bare_rock' && p.kind === 'Viewpoint')
    return 'Rotate the model to see how the rock rises above the surrounding land. This marker identifies the rock itself. A public ascent has not been verified.'
  if (p.outside)
    return 'Take in the exterior from a public street. Check access with the owner before making a special journey.'
  return ''
}
