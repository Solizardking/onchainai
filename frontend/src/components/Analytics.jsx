import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  TrendingDown,
  BarChart3, 
  PieChart, 
  Activity,
  DollarSign,
  Users,
  Database,
  Calendar,
  Filter
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart as RechartsPieChart, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts'

const Analytics = () => {
  const [timeRange, setTimeRange] = useState('7d')
  const [analytics, setAnalytics] = useState(null)

  // Mock data - in production, fetch from API
  useEffect(() => {
    const mockAnalytics = {
      overview: {
        total_value_locked: 12456789,
        total_submissions: 15678,
        active_validators: 234,
        network_health: 98.5,
        changes: {
          tvl: 12.5,
          submissions: 8.3,
          validators: -2.1,
          health: 0.2
        }
      },
      submissionTrends: [
        { date: '2024-01-08', submissions: 120, quality: 78.5, rewards: 15600 },
        { date: '2024-01-09', submissions: 145, quality: 82.1, rewards: 18900 },
        { date: '2024-01-10', submissions: 132, quality: 79.8, rewards: 17200 },
        { date: '2024-01-11', submissions: 167, quality: 85.2, rewards: 22100 },
        { date: '2024-01-12', submissions: 189, quality: 87.4, rewards: 25800 },
        { date: '2024-01-13', submissions: 156, quality: 83.9, rewards: 21400 },
        { date: '2024-01-14', submissions: 178, quality: 86.1, rewards: 24600 }
      ],
      qualityDistribution: [
        { name: 'Diamond (90-100%)', value: 15, color: '#8B5CF6' },
        { name: 'Gold (80-89%)', value: 28, color: '#F59E0B' },
        { name: 'Silver (70-79%)', value: 35, color: '#06B6D4' },
        { name: 'Bronze (60-69%)', value: 18, color: '#10B981' },
        { name: 'Basic (<60%)', value: 4, color: '#6B7280' }
      ],
      typeDistribution: [
        { type: 'Text', count: 4567, percentage: 35.2 },
        { type: 'PDF', count: 3421, percentage: 26.4 },
        { type: 'Image', count: 2890, percentage: 22.3 },
        { type: 'JSON', count: 1456, percentage: 11.2 },
        { type: 'CSV', count: 634, percentage: 4.9 }
      ],
      rewardTrends: [
        { date: '2024-01-08', rewards: 156000, validators: 89 },
        { date: '2024-01-09', rewards: 189000, validators: 91 },
        { date: '2024-01-10', rewards: 172000, validators: 88 },
        { date: '2024-01-11', rewards: 221000, validators: 94 },
        { date: '2024-01-12', rewards: 258000, validators: 96 },
        { date: '2024-01-13', rewards: 214000, validators: 93 },
        { date: '2024-01-14', rewards: 246000, validators: 95 }
      ],
      topPerformers: [
        { address: 'AJu9...VTM8', submissions: 45, quality: 94.2, rewards: 67800 },
        { address: 'BKv8...XYZ9', submissions: 38, quality: 91.7, rewards: 58900 },
        { address: 'CL9m...ABC1', submissions: 42, quality: 89.3, rewards: 54600 },
        { address: 'DM4n...DEF2', submissions: 35, quality: 87.8, rewards: 48200 },
        { address: 'EN5o...GHI3', submissions: 29, quality: 86.1, rewards: 41700 }
      ]
    }

    setAnalytics(mockAnalytics)
  }, [timeRange])

  const formatCurrency = (value) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`
    } else if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`
    }
    return `$${value}`
  }

  const formatAddress = (address) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8"
      >
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">Analytics</h1>
          <p className="text-xl text-muted-foreground">
            Platform insights and performance metrics
          </p>
        </div>
        <div className="flex items-center space-x-2 mt-4 sm:mt-0">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Last 24h</SelectItem>
              <SelectItem value="7d">Last 7 days</SelectItem>
              <SelectItem value="30d">Last 30 days</SelectItem>
              <SelectItem value="90d">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm">
            <Filter className="h-4 w-4 mr-2" />
            Filter
          </Button>
        </div>
      </motion.div>

      {/* Overview Stats */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value Locked</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(analytics.overview.total_value_locked)}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              {analytics.overview.changes.tvl > 0 ? (
                <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
              )}
              <span className={analytics.overview.changes.tvl > 0 ? "text-green-600" : "text-red-600"}>
                {Math.abs(analytics.overview.changes.tvl)}%
              </span>
              <span className="ml-1">from last period</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.overview.total_submissions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              <span className="text-green-600">{analytics.overview.changes.submissions}%</span>
              <span className="ml-1">from last period</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Validators</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.overview.active_validators}</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingDown className="h-3 w-3 text-red-500 mr-1" />
              <span className="text-red-600">{Math.abs(analytics.overview.changes.validators)}%</span>
              <span className="ml-1">from last period</span>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network Health</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analytics.overview.network_health}%</div>
            <p className="text-xs text-muted-foreground flex items-center">
              <TrendingUp className="h-3 w-3 text-green-500 mr-1" />
              <span className="text-green-600">{analytics.overview.changes.health}%</span>
              <span className="ml-1">from last period</span>
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Charts */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="grid lg:grid-cols-2 gap-6 mb-8"
      >
        {/* Submission Trends */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Submission Trends
            </CardTitle>
            <CardDescription>Daily submissions and quality scores over time</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={analytics.submissionTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="date" 
                  tickFormatter={formatDate}
                  fontSize={12}
                />
                <YAxis fontSize={12} />
                <Tooltip 
                  labelFormatter={(value) => formatDate(value)}
                  formatter={(value, name) => [
                    name === 'submissions' ? value : name === 'quality' ? `${value}%` : `₮${value}`,
                    name === 'submissions' ? 'Submissions' : name === 'quality' ? 'Quality' : 'Rewards'
                  ]}
                />
                <Area 
                  type="monotone" 
                  dataKey="submissions" 
                  stackId="1"
                  stroke="#8B5CF6" 
                  fill="#8B5CF6" 
                  fillOpacity={0.3}
                />
                <Area 
                  type="monotone" 
                  dataKey="quality" 
                  stackId="2"
                  stroke="#F59E0B" 
                  fill="#F59E0B" 
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Quality Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <PieChart className="h-5 w-5 mr-2" />
              Quality Distribution
            </CardTitle>
            <CardDescription>Breakdown of submissions by quality tier</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <RechartsPieChart>
                <Pie
                  data={analytics.qualityDistribution}
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  dataKey="value"
                  label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`}
                >
                  {analytics.qualityDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${value}%`, 'Percentage']} />
                <Legend />
              </RechartsPieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>

      {/* Detailed Analytics */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Detailed Analytics</CardTitle>
            <CardDescription>In-depth platform metrics and insights</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="rewards" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="rewards">Rewards</TabsTrigger>
                <TabsTrigger value="types">Data Types</TabsTrigger>
                <TabsTrigger value="performers">Top Performers</TabsTrigger>
                <TabsTrigger value="network">Network</TabsTrigger>
              </TabsList>
              
              <TabsContent value="rewards" className="space-y-4">
                <div className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={analytics.rewardTrends}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="date" 
                        tickFormatter={formatDate}
                        fontSize={12}
                      />
                      <YAxis fontSize={12} />
                      <Tooltip 
                        labelFormatter={(value) => formatDate(value)}
                        formatter={(value, name) => [
                          name === 'rewards' ? `₮${value.toLocaleString()}` : value,
                          name === 'rewards' ? 'TERM Rewards' : 'Validators'
                        ]}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="rewards" 
                        stroke="#8B5CF6" 
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="validators" 
                        stroke="#F59E0B" 
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </TabsContent>
              
              <TabsContent value="types" className="space-y-4">
                <div className="space-y-4">
                  {analytics.typeDistribution.map((type, index) => (
                    <div key={type.type} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-4 h-4 rounded bg-primary" />
                        <div>
                          <div className="font-medium">{type.type}</div>
                          <div className="text-sm text-muted-foreground">
                            {type.count.toLocaleString()} submissions
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">{type.percentage}%</div>
                        <div className="w-20 bg-muted rounded-full h-2 mt-1">
                          <div 
                            className="bg-primary h-2 rounded-full" 
                            style={{ width: `${type.percentage}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="performers" className="space-y-4">
                <div className="space-y-4">
                  {analytics.topPerformers.map((performer, index) => (
                    <div key={performer.address} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                          #{index + 1}
                        </div>
                        <div>
                          <div className="font-medium">{formatAddress(performer.address)}</div>
                          <div className="text-sm text-muted-foreground">
                            {performer.submissions} submissions
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-medium">₮{performer.rewards.toLocaleString()}</div>
                        <div className="text-sm text-muted-foreground">
                          {performer.quality}% avg quality
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>
              
              <TabsContent value="network" className="space-y-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold">Network Status</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span>Network Health</span>
                        <Badge variant="default" className="bg-green-500">
                          {analytics.overview.network_health}%
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Active Validators</span>
                        <span className="font-medium">{analytics.overview.active_validators}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Consensus Rate</span>
                        <span className="font-medium">99.2%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Avg Block Time</span>
                        <span className="font-medium">0.4s</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h3 className="font-semibold">Performance Metrics</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span>TPS (Transactions/sec)</span>
                        <span className="font-medium">2,847</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Validation Speed</span>
                        <span className="font-medium">1.2s avg</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Storage Efficiency</span>
                        <span className="font-medium">94.7%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Network Uptime</span>
                        <span className="font-medium">99.98%</span>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

export default Analytics
