import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  TrendingUp, 
  Database, 
  Award, 
  Users, 
  FileText,
  Eye,
  Download,
  Filter,
  Search,
  Calendar,
  Coins
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Progress } from '@/components/ui/progress'

const Dashboard = () => {
  const [stats, setStats] = useState(null)
  const [submissions, setSubmissions] = useState([])
  const [filteredSubmissions, setFilteredSubmissions] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [filterTier, setFilterTier] = useState('all')
  const [filterType, setFilterType] = useState('all')

  // Mock data - in production, fetch from API
  useEffect(() => {
    const mockStats = {
      total_submissions: 1247,
      validated_submissions: 1089,
      validation_rate: 87.3,
      total_rewards_distributed: 2456789,
      average_quality_score: 78.5,
      tier_distribution: {
        'Diamond': 156,
        'Gold': 342,
        'Silver': 456,
        'Bronze': 293
      },
      type_distribution: {
        'text': 567,
        'image': 234,
        'pdf': 189,
        'json': 145,
        'csv': 112
      }
    }

    const mockSubmissions = [
      {
        id: 1,
        filename: 'solana_defi_analysis.pdf',
        submitter_address: 'AJu9...VTM8',
        data_type: 'pdf',
        quality_score: 92.5,
        term_reward: 1850,
        tier: 'Diamond',
        validated: true,
        submitted_at: '2024-01-15T10:30:00Z',
        data_size: 2.4
      },
      {
        id: 2,
        filename: 'nft_metadata.json',
        submitter_address: 'BKv8...XYZ9',
        data_type: 'json',
        quality_score: 85.2,
        term_reward: 1420,
        tier: 'Gold',
        validated: true,
        submitted_at: '2024-01-14T15:45:00Z',
        data_size: 0.8
      },
      {
        id: 3,
        filename: 'trading_data.csv',
        submitter_address: 'CL9m...ABC1',
        data_type: 'csv',
        quality_score: 78.9,
        term_reward: 1180,
        tier: 'Silver',
        validated: false,
        submitted_at: '2024-01-14T09:20:00Z',
        data_size: 5.2
      },
      {
        id: 4,
        filename: 'solana_logo_variations.png',
        submitter_address: 'DM4n...DEF2',
        data_type: 'image',
        quality_score: 71.3,
        term_reward: 890,
        tier: 'Silver',
        validated: true,
        submitted_at: '2024-01-13T14:10:00Z',
        data_size: 1.6
      },
      {
        id: 5,
        filename: 'smart_contract_docs.txt',
        submitter_address: 'EN5o...GHI3',
        data_type: 'text',
        quality_score: 66.7,
        term_reward: 720,
        tier: 'Bronze',
        validated: true,
        submitted_at: '2024-01-13T11:30:00Z',
        data_size: 0.3
      }
    ]

    setStats(mockStats)
    setSubmissions(mockSubmissions)
    setFilteredSubmissions(mockSubmissions)
  }, [])

  // Filter submissions based on search and filters
  useEffect(() => {
    let filtered = submissions.filter(submission => {
      const matchesSearch = submission.filename.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           submission.submitter_address.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesTier = filterTier === 'all' || submission.tier === filterTier
      const matchesType = filterType === 'all' || submission.data_type === filterType
      
      return matchesSearch && matchesTier && matchesType
    })
    
    setFilteredSubmissions(filtered)
  }, [submissions, searchTerm, filterTier, filterType])

  const getTierColor = (tier) => {
    switch (tier) {
      case 'Diamond': return 'bg-gradient-to-r from-purple-500 to-pink-500'
      case 'Gold': return 'bg-gradient-to-r from-yellow-500 to-orange-500'
      case 'Silver': return 'bg-gradient-to-r from-blue-500 to-cyan-500'
      case 'Bronze': return 'bg-gradient-to-r from-green-500 to-emerald-500'
      default: return 'bg-gradient-to-r from-gray-500 to-slate-500'
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatAddress = (address) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`
  }

  if (!stats) {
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
        className="mb-8"
      >
        <h1 className="text-3xl sm:text-4xl font-bold mb-2">Dashboard</h1>
        <p className="text-xl text-muted-foreground">
          Monitor your data submissions and platform analytics
        </p>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8"
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_submissions.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+12%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Validation Rate</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.validation_rate}%</div>
            <Progress value={stats.validation_rate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">TERM Rewards</CardTitle>
            <Coins className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">₮{(stats.total_rewards_distributed / 1000000).toFixed(1)}M</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+23%</span> from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Quality</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.average_quality_score}%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+5.2%</span> from last month
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Tier Distribution */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        className="grid lg:grid-cols-2 gap-6 mb-8"
      >
        <Card>
          <CardHeader>
            <CardTitle>Tier Distribution</CardTitle>
            <CardDescription>Breakdown of submissions by quality tier</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(stats.tier_distribution).map(([tier, count]) => (
              <div key={tier} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Badge className={`${getTierColor(tier)} text-white`}>
                    {tier}
                  </Badge>
                  <span className="text-sm">{count} submissions</span>
                </div>
                <div className="text-sm font-medium">
                  {((count / stats.total_submissions) * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Data Type Distribution</CardTitle>
            <CardDescription>Breakdown of submissions by file type</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {Object.entries(stats.type_distribution).map(([type, count]) => (
              <div key={type} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm capitalize">{type}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="text-sm font-medium">{count}</div>
                  <div className="w-20 bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full" 
                      style={{ width: `${(count / Math.max(...Object.values(stats.type_distribution))) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.div>

      {/* Submissions Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Recent Submissions</CardTitle>
            <CardDescription>Your latest data submissions and their status</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1">
                <Input
                  placeholder="Search submissions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full"
                />
              </div>
              <Select value={filterTier} onValueChange={setFilterTier}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by tier" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tiers</SelectItem>
                  <SelectItem value="Diamond">Diamond</SelectItem>
                  <SelectItem value="Gold">Gold</SelectItem>
                  <SelectItem value="Silver">Silver</SelectItem>
                  <SelectItem value="Bronze">Bronze</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="text">Text</SelectItem>
                  <SelectItem value="image">Image</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                  <SelectItem value="json">JSON</SelectItem>
                  <SelectItem value="csv">CSV</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Submissions List */}
            <div className="space-y-4">
              {filteredSubmissions.map((submission, index) => (
                <motion.div
                  key={submission.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                  className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{submission.filename}</span>
                        <Badge className={`${getTierColor(submission.tier)} text-white text-xs`}>
                          {submission.tier}
                        </Badge>
                        {submission.validated ? (
                          <Badge variant="secondary" className="text-xs">
                            Validated
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-xs">
                            Pending
                          </Badge>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                        <span>By {formatAddress(submission.submitter_address)}</span>
                        <span>{submission.data_size} MB</span>
                        <span>{formatDate(submission.submitted_at)}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          Quality: {submission.quality_score}%
                        </div>
                        <div className="text-sm text-green-600 font-medium">
                          ₮{submission.term_reward}
                        </div>
                      </div>
                      
                      <div className="flex space-x-2">
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {filteredSubmissions.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No submissions found matching your criteria</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

export default Dashboard
