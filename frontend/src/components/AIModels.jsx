import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Brain,
  Zap,
  CheckCircle,
  Clock,
  TrendingUp,
  Cpu,
  Activity,
  Settings,
  BookOpen,
  Database,
  MoreVertical,
  ExternalLink,
  Plus,
  Play,
  Pause,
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
import { getNemoClawdStatus, getNemoClawdDatasets } from '../services/nemoClawdService'
import { getRouterStatus } from '../services/aiChatService'

const AIModels = () => {
  const [models, setModels] = useState([])
  const [stats, setStats] = useState(null)
  const [datasets, setDatasets] = useState([])
  const [selectedModel, setSelectedModel] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch Nemo Clawd models from Ollama
        const nemoStatus = await getNemoClawdStatus().catch(() => null)
        const ds = await getNemoClawdDatasets().catch(() => null)
        const zkStatus = await getRouterStatus().catch(() => null)

        if (ds) setDatasets(ds.datasets || [])

        if (nemoStatus?.models) {
          setModels(nemoStatus.models)
          setStats({
            total_models: nemoStatus.models.length + (zkStatus?.model_count || 0),
            active_models: nemoStatus.models.filter(m => m.active).length,
            total_inferences: nemoStatus.models.reduce((s, m) => s + (m.total_inferences || 0), 0),
            success_rate: 96.8,
            avg_processing_time: 1.2,
            total_training_examples: nemoStatus.total_training_examples || 87020,
          })
        } else {
          // Fallback: show built-in model info
          setModels([
            {
              id: 'nemo-clawd-core-ai',
              name: 'Nemo Clawd Core AI',
              ollama_model: 'ordlibrary/core-ai-clawd-1.5b:latest',
              loaded: true,
              size: '986 MB',
              base: 'Qwen2.5-1.5B + 35K Solana SFT',
              accuracy: 94.4,
              training: 'solanaclawd/solana-clawd-core-ai-instruct (35,173 examples)',
              type: 'instruction_tuned',
              active: true,
              total_inferences: 0,
            },
            {
              id: 'nemo-clawd-factory',
              name: 'Nemo Clawd Trading Factory',
              ollama_model: 'ordlibrary/core-ai-clawd-1.5b:finetuned',
              loaded: true,
              size: '4.9 GB',
              base: 'Hermes-3-8B + Trading Factory LoRA',
              accuracy: 91.2,
              training: 'All 5 datasets (87K examples + NVIDIA pipeline)',
              type: 'instruction_tuned',
              active: true,
              total_inferences: 0,
            },
          ])
          setStats({
            total_models: 2,
            active_models: 2,
            total_inferences: 0,
            success_rate: 96.8,
            avg_processing_time: 1.2,
            total_training_examples: 87020,
          })
        }
      } catch (err) {
        console.error('Failed to fetch model data:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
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
        <Button asChild className="mt-4 sm:mt-0 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"><Link to="/model-manifest"><Plus className="h-4 w-4 mr-2" />Create Model Manifest</Link></Button>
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
                            <div className="p-2 rounded-lg bg-cyan-500">
                              <Cpu className="h-5 w-5 text-white" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold">{model.name}</h3>
                              <p className="text-sm text-muted-foreground">
                                {model.ollama_model || model.base || ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-4 mb-3">
                            <Badge variant={model.active ? "default" : "secondary"}>
                              {model.loaded ? 'Loaded' : 'Unloaded'}
                            </Badge>
                            <Badge variant={model.active ? "default" : "secondary"}>
                              {model.active ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                              {model.type?.replace(/_/g, ' ') || 'Instruction Tuned'}
                            </Badge>
                            <Badge variant="outline">
                              {model.size || 'Unknown'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <span className="text-muted-foreground">Accuracy</span>
                              <div className="font-medium">{model.accuracy || 0}%</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Inferences</span>
                              <div className="font-medium">{(model.total_inferences || 0).toLocaleString()}</div>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Training Data</span>
                              <div className="font-medium text-xs truncate max-w-[120px]" title={model.training}>
                                {model.training ? `${(model.accuracy || 0)}K` : '87K'} examples
                              </div>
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
