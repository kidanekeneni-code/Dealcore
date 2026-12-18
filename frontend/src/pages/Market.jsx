import { useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { usePageStyles } from '../hooks/usePageStyles'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend
} from 'recharts'

const GOLD = '#C9A84C'
const GREEN = '#8EB69B'
const DARK_GREEN = '#235347'
const CREAM = '#DAF1DE'

function Market() {
  const { colors, page } = usePageStyles()
  const [stats, setStats] = useState({
    totalListings: 0, totalUsers: 0, totalMatches: 0,
    totalMessages: 0, categoryData: [], priceData: [],
    cityData: [], activityData: [], recentListings: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadStats()
  }, [])

  async function loadStats() {
    const [
      { count: totalListings },
      { count: totalUsers },
      { count: totalMatches },
      { count: totalMessages },
      { data: listings },
      { data: users }
    ] = await Promise.all([
      supabase.from('listings').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('users').select('*', { count: 'exact', head: true }),
      supabase.from('matches').select('*', { count: 'exact', head: true }),
      supabase.from('messages').select('*', { count: 'exact', head: true }),
      supabase.from('listings').select('category, price, location_city, created_at').eq('status', 'active'),
      supabase.from('users').select('created_at')
    ])

    // Category distribution
    const catMap = {}
    listings?.forEach(l => { catMap[l.category] = (catMap[l.category] || 0) + 1 })
    const categoryData = Object.entries(catMap).map(([name, value]) => ({ name, value }))

    // City distribution
    const cityMap = {}
    listings?.forEach(l => { if (l.location_city) cityMap[l.location_city] = (cityMap[l.location_city] || 0) + 1 })
    const cityData = Object.entries(cityMap).map(([city, count]) => ({ city, count })).slice(0, 6)

    // Price ranges
    const ranges = [
      { range: '< 50K', min: 0, max: 50000 },
      { range: '50K-200K', min: 50000, max: 200000 },
      { range: '200K-500K', min: 200000, max: 500000 },
      { range: '500K-1M', min: 500000, max: 1000000 },
      { range: '1M+', min: 1000000, max: Infinity }
    ]
    const priceData = ranges.map(r => ({
      range: r.range,
      count: listings?.filter(l => l.price >= r.min && l.price < r.max).length || 0
    }))

    // Monthly activity (last 6 months)
    const months = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date()
      d.setMonth(d.getMonth() - i)
      const label = d.toLocaleString('default', { month: 'short' })
      const monthStr = d.toISOString().substring(0, 7)
      const listingCount = listings?.filter(l => l.created_at?.startsWith(monthStr)).length || 0
      const userCount = users?.filter(u => u.created_at?.startsWith(monthStr)).length || 0
      months.push({ month: label, listings: listingCount, users: userCount })
    }

    // Radar data for categories
    const radarData = categoryData.slice(0, 6).map(c => ({
      category: c.name.split(' ')[0], value: c.value, fullMark: Math.max(...categoryData.map(d => d.value))
    }))

    setStats({
      totalListings: totalListings || 0,
      totalUsers: totalUsers || 0,
      totalMatches: totalMatches || 0,
      totalMessages: totalMessages || 0,
      categoryData,
      priceData,
      cityData,
      activityData: months,
      radarData,
      recentListings: listings?.slice(0, 5) || []
    })
    setLoading(false)
  }

  const PIE_COLORS = [GOLD, GREEN, DARK_GREEN, '#DAF1DE', '#163B32', '#0B2B26', CREAM]

  const statCards = [
    { label: 'Active Listings', value: stats.totalListings, icon: '📦', color: GOLD },
    { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: GREEN },
    { label: 'AI Matches Made', value: stats.totalMatches, icon: '🤖', color: '#8EB69B' },
    { label: 'Messages Sent', value: stats.totalMessages, icon: '💬', color: DARK_GREEN }
  ]

  const card = {
    backgroundColor: colors.card,
    borderRadius: '20px',
    padding: '25px',
    border: `1px solid ${colors.cardBorder}`,
    boxShadow: `0 4px 30px rgba(0,0,0,0.15)`,
  }

  const tooltipStyle = {
    contentStyle: {
      backgroundColor: colors.card,
      border: `1px solid ${colors.accent}`,
      borderRadius: '10px', color: colors.text
    }
  }

  if (loading) return (
    <div style={{ ...page, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
      <div style={{ textAlign: 'center' }}>
        <p style={{ fontSize: '40px', marginBottom: '15px' }}>📊</p>
        <p style={{ color: colors.textSub }}>Loading market data...</p>
      </div>
    </div>
  )

  return (
    <div style={{ ...page, backgroundColor: colors.bg }}>
      <div style={{ maxWidth: '1300px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '30px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '900', color: colors.text, marginBottom: '6px', fontFamily: 'Playfair Display, serif' }}>
            Market <span style={{ color: GOLD }}>Analytics</span>
          </h1>
          <p style={{ color: colors.textSub, fontSize: '15px' }}>
            Real-time insights from the DealCore marketplace
          </p>
        </div>

        {/* Stat Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {statCards.map((s, i) => (
            <div key={i} className="card-hover" style={{
              ...card,
              background: `linear-gradient(135deg, ${colors.card}, ${colors.cardBorder})`,
              borderLeft: `4px solid ${s.color}`,
              display: 'flex', alignItems: 'center', gap: '16px'
            }}>
              <div style={{
                width: '56px', height: '56px', borderRadius: '16px',
                backgroundColor: s.color + '22',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '26px', flexShrink: 0,
                boxShadow: `0 0 20px ${s.color}30`
              }}>{s.icon}</div>
              <div>
                <p style={{ fontSize: '28px', fontWeight: '900', color: s.color, lineHeight: 1 }}>
                  {s.value.toLocaleString()}
                </p>
                <p style={{ color: colors.textSub, fontSize: '13px', marginTop: '4px' }}>{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Main Chart Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '16px' }}>

          {/* Area Chart - Activity Over Time */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '5px', fontSize: '16px', fontWeight: '700' }}>
              📈 Market Activity
            </h3>
            <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '20px' }}>Listings & users over last 6 months</p>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={stats.activityData}>
                <defs>
                  <linearGradient id="listingsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GOLD} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={GOLD} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="usersGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={GREEN} stopOpacity={0.4} />
                    <stop offset="95%" stopColor={GREEN} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke={colors.textSub} fontSize={12} />
                <YAxis stroke={colors.textSub} fontSize={12} />
                <Tooltip {...tooltipStyle} />
                <Legend />
                <Area type="monotone" dataKey="listings" stroke={GOLD} strokeWidth={3} fill="url(#listingsGrad)" name="Listings" />
                <Area type="monotone" dataKey="users" stroke={GREEN} strokeWidth={3} fill="url(#usersGrad)" name="New Users" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Pie Chart - Categories */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '5px', fontSize: '16px', fontWeight: '700' }}>
              🍩 Category Split
            </h3>
            <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '10px' }}>Distribution by category</p>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={stats.categoryData}
                  cx="50%" cy="50%"
                  innerRadius={50} outerRadius={80}
                  paddingAngle={4} dataKey="value"
                >
                  {stats.categoryData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '5px' }}>
              {stats.categoryData.map((c, i) => (
                <span key={i} style={{
                  fontSize: '11px', padding: '3px 8px', borderRadius: '10px',
                  backgroundColor: PIE_COLORS[i % PIE_COLORS.length] + '30',
                  color: PIE_COLORS[i % PIE_COLORS.length],
                  fontWeight: '600'
                }}>{c.name.split(' ')[0]}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Second Row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>

          {/* Bar Chart - Cities */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '5px', fontSize: '16px', fontWeight: '700' }}>🏙️ Top Cities</h3>
            <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '15px' }}>Listings by city</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.cityData} layout="vertical">
                <XAxis type="number" stroke={colors.textSub} fontSize={11} />
                <YAxis type="category" dataKey="city" stroke={colors.textSub} fontSize={11} width={80} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" fill={GOLD} radius={[0, 6, 6, 0]} name="Listings">
                  {stats.cityData.map((_, i) => (
                    <Cell key={i} fill={i === 0 ? GOLD : GREEN} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Price Range Bar */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '5px', fontSize: '16px', fontWeight: '700' }}>💰 Price Ranges</h3>
            <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '15px' }}>ETB distribution</p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.priceData}>
                <XAxis dataKey="range" stroke={colors.textSub} fontSize={10} />
                <YAxis stroke={colors.textSub} fontSize={11} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Listings">
                  {stats.priceData.map((_, i) => (
                    <Cell key={i} fill={[GOLD, GREEN, DARK_GREEN, '#8EB69B', '#DAF1DE'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Radar Chart */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '5px', fontSize: '16px', fontWeight: '700' }}>🕸️ Category Radar</h3>
            <p style={{ color: colors.textSub, fontSize: '13px', marginBottom: '5px' }}>Market coverage</p>
            <ResponsiveContainer width="100%" height={210}>
              <RadarChart data={stats.radarData || []}>
                <PolarGrid stroke={colors.accent} />
                <PolarAngleAxis dataKey="category" stroke={colors.textSub} fontSize={11} />
                <Radar name="Listings" dataKey="value" stroke={GOLD} fill={GOLD} fillOpacity={0.25} strokeWidth={2} />
                <Tooltip {...tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bottom: Market Insights */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>

          {/* Top Categories Table */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '20px', fontSize: '16px', fontWeight: '700' }}>
              📋 Category Rankings
            </h3>
            {stats.categoryData.sort((a, b) => b.value - a.value).map((cat, i) => {
              const maxVal = Math.max(...stats.categoryData.map(c => c.value))
              const pct = maxVal > 0 ? (cat.value / maxVal) * 100 : 0
              return (
                <div key={i} style={{ marginBottom: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                    <span style={{ color: colors.text, fontSize: '14px', fontWeight: '600' }}>
                      {['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {cat.name}
                    </span>
                    <span style={{ color: GOLD, fontWeight: '700', fontSize: '14px' }}>{cat.value}</span>
                  </div>
                  <div style={{ backgroundColor: colors.cardBorder, borderRadius: '10px', height: '8px', overflow: 'hidden' }}>
                    <div style={{
                      height: '100%', borderRadius: '10px',
                      width: `${pct}%`,
                      background: i === 0 ? `linear-gradient(90deg, ${GOLD}, ${GREEN})` : `linear-gradient(90deg, ${GREEN}, ${DARK_GREEN})`,
                      transition: 'width 1s ease',
                      boxShadow: i === 0 ? `0 0 8px ${GOLD}60` : 'none'
                    }} />
                  </div>
                </div>
              )
            })}
          </div>

          {/* Market Health */}
          <div style={card}>
            <h3 style={{ color: colors.text, marginBottom: '20px', fontSize: '16px', fontWeight: '700' }}>
              💡 Market Insights
            </h3>
            {[
              {
                title: 'Match Rate',
                value: stats.totalListings > 0 ? Math.round((stats.totalMatches / stats.totalListings) * 100) : 0,
                suffix: '%', desc: 'AI matching success rate', color: GOLD
              },
              {
                title: 'Avg Messages/User',
                value: stats.totalUsers > 0 ? Math.round(stats.totalMessages / stats.totalUsers) : 0,
                suffix: '', desc: 'Engagement per user', color: GREEN
              },
              {
                title: 'Listings/User',
                value: stats.totalUsers > 0 ? (stats.totalListings / stats.totalUsers).toFixed(1) : 0,
                suffix: '', desc: 'Average listings per user', color: '#8EB69B'
              }
            ].map((insight, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', gap: '18px',
                padding: '15px', borderRadius: '14px',
                backgroundColor: colors.cardBorder + '50',
                border: `1px solid ${insight.color}30`,
                marginBottom: '12px'
              }}>
                <div style={{ textAlign: 'center', minWidth: '70px' }}>
                  <p style={{ fontSize: '30px', fontWeight: '900', color: insight.color, lineHeight: 1 }}>
                    {insight.value}{insight.suffix}
                  </p>
                </div>
                <div>
                  <p style={{ color: colors.text, fontWeight: '700', fontSize: '15px' }}>{insight.title}</p>
                  <p style={{ color: colors.textSub, fontSize: '13px', marginTop: '2px' }}>{insight.desc}</p>
                </div>
              </div>
            ))}

            {/* Line chart mini */}
            <div style={{ marginTop: '15px' }}>
              <p style={{ color: colors.textSub, fontSize: '12px', marginBottom: '8px' }}>30-day trend</p>
              <ResponsiveContainer width="100%" height={80}>
                <LineChart data={stats.activityData}>
                  <Line type="monotone" dataKey="listings" stroke={GOLD} strokeWidth={2} dot={false} />
                  <Tooltip {...tooltipStyle} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Market