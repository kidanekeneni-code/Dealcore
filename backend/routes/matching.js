const express = require('express')
const router = express.Router()
const Groq = require('groq-sdk')
const { createClient } = require('@supabase/supabase-js')

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY)

router.post('/match-listing', async (req, res) => {
  const { listing_id } = req.body
  console.log('Match request received for listing:', listing_id)

  try {
    // Step 1: Get listing
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('*')
      .eq('id', listing_id)
      .single()

    if (listingError || !listing) {
      console.log('Listing error:', listingError)
      return res.status(404).json({ error: 'Listing not found' })
    }
    console.log('Listing found:', listing.title, listing.category, listing.price)

    // Step 2: Get all buyer preferences
    const { data: preferences, error: prefError } = await supabase
      .from('buyer_preferences')
      .select('*')

    if (prefError) {
      console.log('Preferences error:', prefError)
      return res.status(500).json({ error: 'Failed to get preferences' })
    }

    console.log('Preferences found:', preferences ? preferences.length : 0)

    if (!preferences || preferences.length === 0) {
      return res.json({ message: 'No buyer preferences found', matches: [] })
    }

    // Step 3: Ask Groq AI to score each buyer
    const prompt = `
You are a marketplace matching assistant in Ethiopia.
A new listing has been posted. Score each buyer preference from 0-100.

NEW LISTING:
- Title: ${listing.title}
- Category: ${listing.category}
- Subcategory: ${listing.subcategory}
- Price: ${listing.price} ETB
- Location: ${listing.location_city}, ${listing.location_region || ''}
- Description: ${listing.description}

BUYER PREFERENCES:
${preferences.map((p, i) => `
Buyer ${i + 1} (ID: ${p.id}):
- Looking for: ${p.category} / ${p.subcategory || 'any'}
- Budget: ${p.min_price || 0} - ${p.max_price || 'unlimited'} ETB
- Location: ${p.location_city || 'any city'}
- Keywords: ${p.keywords ? p.keywords.join(', ') : 'none'}
`).join('\n')}

SCORING RULES:
- Category match = 40 points
- Price within budget = 30 points
- Location match = 20 points
- Keywords match = 10 points

Return ONLY a valid JSON array, nothing else, no explanation:
[{"preference_id": "exact-uuid-here", "score": 85}]
`

    console.log('Asking Groq AI to score matches...')

    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.1,
      max_tokens: 500
    })

    const responseText = completion.choices[0].message.content.trim()
    console.log('Groq response:', responseText)

    // Step 4: Parse AI response
    let scores = []
    try {
      const jsonMatch = responseText.match(/\[[\s\S]*\]/)
      if (jsonMatch) {
        scores = JSON.parse(jsonMatch[0])
        console.log('Parsed scores:', scores)
      } else {
        console.log('No JSON array found in response')
      }
    } catch (parseError) {
      console.error('Parse error:', parseError)
      return res.status(500).json({ error: 'Failed to parse AI response' })
    }

    // Step 5: Save matches with score >= 60
    const goodMatches = scores.filter(s => s.score >= 60)
    console.log('Good matches (score >= 60):', goodMatches.length)

    const savedMatches = []

    for (const match of goodMatches) {
      const preference = preferences.find(p =>
        String(p.id) === String(match.preference_id)
      )

      if (!preference) {
        console.log('Preference not found for id:', match.preference_id)
        continue
      }

      // Check if match already exists
      const { data: existing } = await supabase
        .from('matches')
        .select('id')
        .eq('listing_id', listing.id)
        .eq('buyer_id', preference.buyer_id)
        .single()

      if (existing) {
        console.log('Match already exists, skipping')
        continue
      }

      // Save new match
      const { data: savedMatch, error: matchError } = await supabase
        .from('matches')
        .insert({
          listing_id: listing.id,
          buyer_id: preference.buyer_id,
          match_score: match.score,
          is_notified: false
        })
        .select()
        .single()

      if (matchError) {
        console.log('Match save error:', matchError)
      } else {
        console.log('Match saved! Score:', match.score)
        savedMatches.push(savedMatch)
      }
    }

    const response = {
      message: `Found ${savedMatches.length} matches!`,
      matches: savedMatches,
      total_buyers_checked: preferences.length
    }

    console.log('Final result:', response.message)
    res.json(response)

  } catch (error) {
    console.error('Matching error:', error)
    res.status(500).json({ error: error.message })
  }
})

router.get('/my-matches/:buyer_id', async (req, res) => {
  const { buyer_id } = req.params
  try {
    const { data: matches } = await supabase
      .from('matches')
      .select('*, listings(*)')
      .eq('buyer_id', buyer_id)
      .order('match_score', { ascending: false })

    res.json({ matches: matches || [] })
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

module.exports = router