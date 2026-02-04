import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Upload, 
  FileText, 
  Image, 
  Database, 
  CheckCircle, 
  AlertCircle,
  Loader2,
  Sparkles,
  TrendingUp,
  Award,
  Eye,
  Download
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'

const DataSubmission = () => {
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const { toast } = useToast()

  const handleDrag = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = (selectedFile) => {
    if (selectedFile.size > 100 * 1024 * 1024) { // 100MB limit
      toast({
        title: "File too large",
        description: "Please select a file smaller than 100MB.",
        variant: "destructive"
      })
      return
    }

    setFile(selectedFile)
    analyzeFile(selectedFile)
  }

  const analyzeFile = async (file) => {
    setAnalyzing(true)
    
    try {
      const formData = new FormData()
      formData.append('file', file)

      // Simulate API call to analyze document
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      // Mock analysis result
      const mockAnalysis = {
        analysis: {
          content_type: file.type.includes('image') ? 'image' : 'text',
          extracted_text: 'Sample extracted text from the document...',
          key_entities: [
            { entity: 'Solana', type: 'blockchain', confidence: 0.95 },
            { entity: 'DeFi', type: 'concept', confidence: 0.88 },
            { entity: 'Smart Contract', type: 'technology', confidence: 0.92 }
          ],
          sentiment_score: 0.7,
          topics: ['blockchain', 'defi', 'smart-contracts', 'solana'],
          quality_assessment: {
            completeness: 85,
            accuracy: 90,
            structure: 88,
            relevance: 92
          },
          solana_relevance: 88,
          confidence_score: 87
        },
        value_assessment: {
          monetary_value: 150.50,
          utility_score: 85,
          rarity_score: 72,
          market_demand: 80,
          technical_quality: 88,
          strategic_importance: 75,
          overall_value: 82,
          reasoning: 'High-quality Solana-focused content with strong technical depth and market relevance.'
        }
      }

      setAnalysis(mockAnalysis)
      
      toast({
        title: "Analysis Complete",
        description: "Your file has been analyzed successfully!",
      })
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: "Failed to analyze the file. Please try again.",
        variant: "destructive"
      })
    } finally {
      setAnalyzing(false)
    }
  }

  const submitToBlockchain = async () => {
    setSubmitting(true)
    
    try {
      // Simulate blockchain submission
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      setSubmitted(true)
      toast({
        title: "Submission Successful!",
        description: "Your data has been submitted to the blockchain and will be validated soon.",
      })
    } catch (error) {
      toast({
        title: "Submission Failed",
        description: "Failed to submit to blockchain. Please try again.",
        variant: "destructive"
      })
    } finally {
      setSubmitting(false)
    }
  }

  const getTierColor = (score) => {
    if (score >= 90) return 'bg-gradient-to-r from-purple-500 to-pink-500'
    if (score >= 80) return 'bg-gradient-to-r from-yellow-500 to-orange-500'
    if (score >= 70) return 'bg-gradient-to-r from-blue-500 to-cyan-500'
    if (score >= 60) return 'bg-gradient-to-r from-green-500 to-emerald-500'
    return 'bg-gradient-to-r from-gray-500 to-slate-500'
  }

  const getTierName = (score) => {
    if (score >= 90) return 'Diamond'
    if (score >= 80) return 'Gold'
    if (score >= 70) return 'Silver'
    if (score >= 60) return 'Bronze'
    return 'Basic'
  }

  return (
    <section className="py-16">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-3xl sm:text-4xl font-bold mb-4"
          >
            Submit Training Data
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-xl text-muted-foreground max-w-2xl mx-auto"
          >
            Upload your data for AI-powered quality analysis and earn TERM tokens based on value assessment
          </motion.p>
        </div>

        <div className="max-w-4xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Upload Section */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Upload className="h-5 w-5 mr-2" />
                    Upload File
                  </CardTitle>
                  <CardDescription>
                    Supported formats: PDF, TXT, JSON, CSV, Images (JPG, PNG)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                      dragActive 
                        ? 'border-primary bg-primary/5' 
                        : 'border-muted-foreground/25 hover:border-muted-foreground/50'
                    }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                  >
                    <input
                      type="file"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      onChange={handleChange}
                      accept=".pdf,.txt,.json,.csv,.jpg,.jpeg,.png"
                    />
                    
                    {file ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-4"
                      >
                        <div className="flex items-center justify-center">
                          {file.type.includes('image') ? (
                            <Image className="h-12 w-12 text-primary" />
                          ) : (
                            <FileText className="h-12 w-12 text-primary" />
                          )}
                        </div>
                        <div>
                          <p className="font-medium">{file.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {(file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                        </div>
                        {analyzing && (
                          <div className="flex items-center justify-center space-x-2">
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span className="text-sm">Analyzing with AI...</span>
                          </div>
                        )}
                      </motion.div>
                    ) : (
                      <div className="space-y-4">
                        <Database className="h-12 w-12 text-muted-foreground mx-auto" />
                        <div>
                          <p className="text-lg font-medium">Drop your file here</p>
                          <p className="text-sm text-muted-foreground">
                            or click to browse
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Analysis Results */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
            >
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Sparkles className="h-5 w-5 mr-2" />
                    AI Analysis
                  </CardTitle>
                  <CardDescription>
                    Real-time quality assessment and value prediction
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <AnimatePresence mode="wait">
                    {!file ? (
                      <motion.div
                        key="no-file"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center h-64 text-muted-foreground"
                      >
                        <div className="text-center">
                          <Eye className="h-12 w-12 mx-auto mb-4 opacity-50" />
                          <p>Upload a file to see AI analysis</p>
                        </div>
                      </motion.div>
                    ) : analyzing ? (
                      <motion.div
                        key="analyzing"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="flex items-center justify-center h-64"
                      >
                        <div className="text-center space-y-4">
                          <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto" />
                          <div>
                            <p className="font-medium">Analyzing with AI...</p>
                            <p className="text-sm text-muted-foreground">
                              Processing document with GPT-4 and Vertex AI
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ) : analysis ? (
                      <motion.div
                        key="results"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        className="space-y-6"
                      >
                        {/* Overall Score */}
                        <div className="text-center">
                          <div className="inline-flex items-center space-x-2 mb-2">
                            <Badge 
                              className={`${getTierColor(analysis.analysis.confidence_score)} text-white px-3 py-1`}
                            >
                              <Award className="h-3 w-3 mr-1" />
                              {getTierName(analysis.analysis.confidence_score)} Tier
                            </Badge>
                          </div>
                          <div className="text-3xl font-bold">
                            {analysis.analysis.confidence_score}%
                          </div>
                          <p className="text-sm text-muted-foreground">Quality Score</p>
                        </div>

                        {/* Quality Metrics */}
                        <div className="space-y-3">
                          {Object.entries(analysis.analysis.quality_assessment).map(([key, value]) => (
                            <div key={key} className="space-y-1">
                              <div className="flex justify-between text-sm">
                                <span className="capitalize">{key.replace('_', ' ')}</span>
                                <span className="font-medium">{value}%</span>
                              </div>
                              <Progress value={value} className="h-2" />
                            </div>
                          ))}
                        </div>

                        {/* Value Assessment */}
                        <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">Estimated Value</span>
                            <span className="text-lg font-bold text-green-600">
                              ${analysis.value_assessment.monetary_value}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">TERM Reward</span>
                            <span className="text-lg font-bold text-purple-600">
                              ₮{Math.floor(analysis.value_assessment.monetary_value * 10)}
                            </span>
                          </div>
                        </div>

                        {/* Submit Button */}
                        <Button
                          onClick={submitToBlockchain}
                          disabled={submitting || submitted}
                          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                        >
                          {submitting ? (
                            <>
                              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                              Submitting to Blockchain...
                            </>
                          ) : submitted ? (
                            <>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Submitted Successfully
                            </>
                          ) : (
                            <>
                              <TrendingUp className="h-4 w-4 mr-2" />
                              Submit to Blockchain
                            </>
                          )}
                        </Button>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Analysis Details */}
          {analysis && (
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="mt-8"
            >
              <Card>
                <CardHeader>
                  <CardTitle>Detailed Analysis</CardTitle>
                  <CardDescription>
                    Comprehensive AI-powered assessment of your data
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="entities">Entities</TabsTrigger>
                      <TabsTrigger value="topics">Topics</TabsTrigger>
                      <TabsTrigger value="value">Value</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="overview" className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-medium mb-2">Content Type</h4>
                          <Badge variant="secondary">{analysis.analysis.content_type}</Badge>
                        </div>
                        <div>
                          <h4 className="font-medium mb-2">Solana Relevance</h4>
                          <div className="flex items-center space-x-2">
                            <Progress value={analysis.analysis.solana_relevance} className="flex-1" />
                            <span className="text-sm font-medium">{analysis.analysis.solana_relevance}%</span>
                          </div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-medium mb-2">Sentiment Analysis</h4>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm">Negative</span>
                          <Progress 
                            value={(analysis.analysis.sentiment_score + 1) * 50} 
                            className="flex-1" 
                          />
                          <span className="text-sm">Positive</span>
                        </div>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="entities" className="space-y-2">
                      {analysis.analysis.key_entities.map((entity, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                          <div>
                            <span className="font-medium">{entity.entity}</span>
                            <Badge variant="outline" className="ml-2 text-xs">
                              {entity.type}
                            </Badge>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            {(entity.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                      ))}
                    </TabsContent>
                    
                    <TabsContent value="topics" className="space-y-2">
                      <div className="flex flex-wrap gap-2">
                        {analysis.analysis.topics.map((topic, index) => (
                          <Badge key={index} variant="secondary">
                            {topic}
                          </Badge>
                        ))}
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="value" className="space-y-4">
                      <div className="grid md:grid-cols-2 gap-4">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span>Utility Score</span>
                            <span className="font-medium">{analysis.value_assessment.utility_score}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Rarity Score</span>
                            <span className="font-medium">{analysis.value_assessment.rarity_score}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Market Demand</span>
                            <span className="font-medium">{analysis.value_assessment.market_demand}%</span>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span>Technical Quality</span>
                            <span className="font-medium">{analysis.value_assessment.technical_quality}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Strategic Importance</span>
                            <span className="font-medium">{analysis.value_assessment.strategic_importance}%</span>
                          </div>
                          <div className="flex justify-between font-bold">
                            <span>Overall Value</span>
                            <span>{analysis.value_assessment.overall_value}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-4">
                        <h4 className="font-medium mb-2">AI Reasoning</h4>
                        <p className="text-sm text-muted-foreground">
                          {analysis.value_assessment.reasoning}
                        </p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}

export default DataSubmission
