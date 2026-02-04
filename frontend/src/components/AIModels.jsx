import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Brain, 
  Zap, 
  CheckCircle, 
  Clock, 
  TrendingUp,
  Users,
  Activity,
  Settings,
  Play,
  Pause,
  MoreVertical,
  Plus
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'

const AIModels = () => {
  const [models, setModels] = useState([])
  const [stats, setStats] = useState(null)
  const [selectedModel, setSelectedModel] = useState(null)

  // Mock data - in production, fetch from API
  useEffect(() => {
    const mockStats = {
      total_models: 156,
      active_models: 142,
      total_inferences: 45678,
      success_rate: 94.2,
      avg_processing_time: 1.8
    }

    const mockModels = [
      {
        id: 1,
        name: 'Solana Sentiment Analyzer',
        type: 'sentiment_analysis',
        authority_address: 'AJu9aQuqFAmrbgPHkfURPmrieb5xksMkGnGYXd8pVTM8',
        model_cid: 'QmX4Rz8vN9mK2pL5qW7tY3uI6oP8jH1sD4fG9cB2aE5xM7',
        api_endpoint: 'https://api.solana-ai.com/models/sentiment',
        accuracy: 92.5,
        term_reward_rate: 150,
        training_complete: true,
        active: true,
        validation_count: 89,
        total_inferences: 12847,
        avg_processing_time: 1.2,
        created_at: '2024-01-10T08:30:00Z',
        last_inference: '2024-01-15T14:22:00Z'
      },
      {
        id: 2,
        name: 'DeFi Protocol Classifier',
        type: 'classification',
        authority_address: 'BKv8mN2pL5qW7tY3uI6oP8jH1sD4fG9cB2aE5xM7zR4',
        model_cid: 'QmY5Sz9wO0nL3qM6rX8uZ4vJ7pQ9kI2tE5gH0dC3bF6yN8',
        api_endpoint: 'https://api.solana-ai.com/models/defi-classifier',
        accuracy: 88.7,
        term_reward_rate: 120,
        training_complete: true,
        active: true,
        validation_count: 67,
        total_inferences: 8934,
        avg_processing_time: 2.1,
        created_at: '2024-01-08T12:15:00Z',
        last_inference: '2024-01-15T13:45:00Z'
      },
      {
        id: 3,
        name: 'Smart Contract Auditor',
        type: 'code_analysis',
        authority_address: 'CL9mnO0pL3qM6rX8uZ4vJ7pQ9kI2tE5gH0dC3bF6yN8A',
        model_cid: 'QmZ6Ta0xP1nM4rN7sY9wA5kL8qR2jI3uF6hG1eD4cG7zO9',
        api_endpoint: 'https://api.solana-ai.com/models/audit',
        accuracy: 95.3,
        term_reward_rate: 200,
        training_complete: false,
        active: false,
        validation_count: 23,
        total_inferences: 0,
        avg_processing_time: 0,
        created_at: '2024-01-12T16:20:00Z',
        last_inference: null
      },
      {
        id: 4,
        name: 'NFT Metadata Generator',
        type: 'text_generation',
        authority_address: 'DM4nP1qM4rN7sY9wA5kL8qR2jI3uF6hG1eD4cG7zO9B',
        model_cid: 'QmA7Ub1yQ2oN5sO8tZ0xB6mM9rP4kJ5vG8iH2fE6dH8aP0',
        api_endpoint: 'https://api.solana-ai.com/models/nft-generator',
        accuracy: 86.9,
        term_reward_rate: 100,
        training_complete: true,
        active: true,
        validation_count: 45,
        total_inferences: 5623,
        avg_processing_time: 3.2,
        created_at: '2024-01-05T09:45:00Z',
        last_inference: '2024-01-15T11:30:00Z'
      }
    ]

    setStats(mockStats)
    setModels(mockModels)
  }, [])

  const getModelTypeIcon = (type) => {
    switch (type) {
      case 'sentiment_analysis': return Brain
      case 'classification': return TrendingUp
      case 'code_analysis': return Settings
      case 'text_generation': return Zap
      default: return Brain
    }
  }

  const getModelTypeColor = (type) => {
    switch (type) {
      case 'sentiment_analysis': return 'bg-purple-500'
      case 'classification': return 'bg-blue-500'
      case 'code_analysis': return 'bg-green-500'
      case 'text_generation': return 'bg-orange-500'
      default: return 'bg-gray-500'
    }
  }

  const formatAddress = (address) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Never'
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const handleModelAction = (modelId, action) => {
    console.log(`${action} model ${modelId}`)
    // In production, make API call to perform action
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
        className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8"
      >
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">AI Models</h1>
          <p className="text-xl text-muted-foreground">
            Manage and monitor your AI models on the Solana network
          </p>
        </div>
        <Button className="mt-4 sm:mt-0 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700">
          <Plus className="h-4 w-4 mr-2" />
          Register Model
        </Button>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8"
      >
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Models</CardTitle>
            <Brain className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_models}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+8</span> this month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Models</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active_models}</div>
            <Progress value={(stats.active_models / stats.total_models) * 100} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inferences</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total_inferences.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+12%</span> from last week
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.success_rate}%</div>
            <Progress value={stats.success_rate} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Response</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avg_processing_time}s</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">-0.3s</span> improvement
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Models List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.2 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Registered Models</CardTitle>
            <CardDescription>Your AI models and their performance metrics</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="all" className="w-full">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="all">All Models</TabsTrigger>
                <TabsTrigger value="active">Active</TabsTrigger>
                <TabsTrigger value="training">Training</TabsTrigger>
                <TabsTrigger value="inactive">Inactive</TabsTrigger>
              </TabsList>
              
              <TabsContent value="all" className="space-y-4 mt-6">
                {models.map((model, index) => {
                  const IconComponent = getModelTypeIcon(model.type)
                  return (
                    <motion.div
                      key={model.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: index * 0.1 }}
                      className="border rounded-lg p-6 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center space-x-3 mb-3">
                            <div className={`p-2 rounded-lg ${getModelTypeColor(model.type)}`}>
                              <IconComponent className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold">{model.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                {formatAddress(model.authority_address)}
                              </p>
                            </div>
                          </div>
                          
                          <div className="flex flex-wrap items-center gap-4 mb-3">
                            <Badge variant={model.active ? "default" : "secondary"}>
                              {model.active ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge variant={model.training_complete ? "default" : "outline"}>
                              {model.training_complete ? 'Trained' : 'Training'}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {model.type.replace('_', ' ')}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Accuracy</span>
                              <div className="font-medium">{model.accuracy}%</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Inferences</span>
                              <div className="font-medium">{model.total_inferences.toLocaleString()}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Reward Rate</span>
                              <div className="font-medium">₮{model.term_reward_rate}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Last Used</span>
                              <div className="font-medium">{formatDate(model.last_inference)}</div>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2">
                          {model.active ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleModelAction(model.id, 'pause')}
                            >
                              <Pause className="h-4 w-4" />
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleModelAction(model.id, 'activate')}
                            >
                              <Play className="h-4 w-4" />
                            </Button>
                          )}
                          
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setSelectedModel(model)}>
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleModelAction(model.id, 'test')}>
                                Test Model
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleModelAction(model.id, 'update')}>
                                Update Model
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-red-600"
                                onClick={() => handleModelAction(model.id, 'delete')}
                              >
                                Delete Model
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                      
                      {model.accuracy && (
                        <div className="mt-4">
                          <div className="flex justify-between text-sm mb-1">
                            <span>Model Accuracy</span>
                            <span>{model.accuracy}%</span>
                          </div>
                          <Progress value={model.accuracy} className="h-2" />
                        </div>
                      )}
                    </motion.div>
                  )
                })}
              </TabsContent>
              
              <TabsContent value="active" className="space-y-4 mt-6">
                {models.filter(model => model.active).map((model, index) => (
                  <div key={model.id} className="border rounded-lg p-4">
                    <h3 className="font-semibold">{model.name}</h3>
                    <p className="text-sm text-muted-foreground">Active model</p>
                  </div>
                ))}
              </TabsContent>
              
              <TabsContent value="training" className="space-y-4 mt-6">
                {models.filter(model => !model.training_complete).map((model, index) => (
                  <div key={model.id} className="border rounded-lg p-4">
                    <h3 className="font-semibold">{model.name}</h3>
                    <p className="text-sm text-muted-foreground">Currently training</p>
                  </div>
                ))}
              </TabsContent>
              
              <TabsContent value="inactive" className="space-y-4 mt-6">
                {models.filter(model => !model.active).map((model, index) => (
                  <div key={model.id} className="border rounded-lg p-4">
                    <h3 className="font-semibold">{model.name}</h3>
                    <p className="text-sm text-muted-foreground">Inactive model</p>
                  </div>
                ))}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}

export default AIModels
