import { useState, useCallback, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
    Upload,
    Image as ImageIcon,
    X,
    Loader2,
    Camera,
    Sparkles,
    ArrowLeft,
    Check,
    FileSearch,
    ListChecks,
    Brain,
    Beaker,
} from 'lucide-react'
import { scanApi } from '@/app/api'

const processingSteps = [
    { id: 'upload', label: 'Uploading image', icon: Upload, duration: 800 },
    { id: 'ocr', label: 'Running OCR', icon: FileSearch, duration: 2000 },
    { id: 'parse', label: 'Parsing ingredients', icon: ListChecks, duration: 1500 },
    { id: 'analyze', label: 'Analyzing claims', icon: Brain, duration: 2000 },
    { id: 'generate', label: 'Generating results', icon: Beaker, duration: 1000 },
]

function ProcessingOverlay({ isProcessing }: { isProcessing: boolean }) {
    const [currentStep, setCurrentStep] = useState(0)
    const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set())

    useEffect(() => {
        if (!isProcessing) {
            setCurrentStep(0)
            setCompletedSteps(new Set())
            return
        }

        let stepIndex = 0
        const timers: NodeJS.Timeout[] = []

        const advanceStep = () => {
            if (stepIndex < processingSteps.length) {
                setCurrentStep(stepIndex)

                const timer = setTimeout(() => {
                    setCompletedSteps(prev => new Set([...prev, stepIndex]))
                    stepIndex++
                    advanceStep()
                }, processingSteps[stepIndex].duration)

                timers.push(timer)
            }
        }

        advanceStep()

        return () => {
            timers.forEach(t => clearTimeout(t))
        }
    }, [isProcessing])

    return (
        <AnimatePresence>
            {isProcessing && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center"
                >
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.9, opacity: 0 }}
                        className="bg-white dark:bg-gray-900 rounded-3xl p-8 max-w-md w-full mx-4 shadow-2xl"
                    >
                        <div className="text-center mb-8">
                            <motion.div
                                animate={{ rotate: 360 }}
                                transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                                className="w-16 h-16 mx-auto mb-4 rounded-full bg-gradient-to-tr from-primary to-teal-400 flex items-center justify-center"
                            >
                                <Sparkles className="w-8 h-8 text-white" />
                            </motion.div>
                            <h2 className="text-xl font-bold mb-1">Analyzing Your Label</h2>
                            <p className="text-muted-foreground text-sm">
                                Please wait while we process your image
                            </p>
                        </div>

                        <div className="space-y-3">
                            {processingSteps.map((step, index) => {
                                const Icon = step.icon
                                const isActive = currentStep === index
                                const isCompleted = completedSteps.has(index)

                                return (
                                    <motion.div
                                        key={step.id}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className={`flex items-center gap-4 p-3 rounded-xl transition-all ${isActive
                                            ? 'bg-primary/10 border border-primary/20'
                                            : isCompleted
                                                ? 'bg-green-50 dark:bg-green-900/20'
                                                : 'bg-gray-50 dark:bg-gray-800/50'
                                            }`}
                                    >
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${isCompleted
                                            ? 'bg-green-500 text-white'
                                            : isActive
                                                ? 'bg-primary text-white'
                                                : 'bg-gray-200 dark:bg-gray-700 text-gray-400'
                                            }`}>
                                            {isCompleted ? (
                                                <motion.div
                                                    initial={{ scale: 0 }}
                                                    animate={{ scale: 1 }}
                                                    transition={{ type: 'spring', stiffness: 500 }}
                                                >
                                                    <Check className="w-5 h-5" />
                                                </motion.div>
                                            ) : isActive ? (
                                                <motion.div
                                                    animate={{ rotate: 360 }}
                                                    transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                                                >
                                                    <Loader2 className="w-5 h-5" />
                                                </motion.div>
                                            ) : (
                                                <Icon className="w-5 h-5" />
                                            )}
                                        </div>
                                        <span className={`font-medium transition-all ${isCompleted
                                            ? 'text-green-600 dark:text-green-400'
                                            : isActive
                                                ? 'text-primary'
                                                : 'text-muted-foreground'
                                            }`}>
                                            {step.label}
                                            {isCompleted && ' ✓'}
                                        </span>
                                    </motion.div>
                                )
                            })}
                        </div>

                        <motion.div
                            className="mt-6 h-1 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden"
                        >
                            <motion.div
                                className="h-full bg-gradient-to-r from-primary to-teal-400"
                                initial={{ width: '0%' }}
                                animate={{
                                    width: `${((completedSteps.size) / processingSteps.length) * 100}%`
                                }}
                                transition={{ duration: 0.5 }}
                            />
                        </motion.div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

export default function Scan() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const categoryId = Number(searchParams.get('category')) || 1

    const [file, setFile] = useState<File | null>(null)
    const [preview, setPreview] = useState<string | null>(null)
    const [claimText, setClaimText] = useState('')
    const [productName, setProductName] = useState('')
    const [brand, setBrand] = useState('')

    const onDrop = useCallback((acceptedFiles: File[]) => {
        const selectedFile = acceptedFiles[0]
        if (selectedFile) {
            setFile(selectedFile)
            setPreview(URL.createObjectURL(selectedFile))
        }
    }, [])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            'image/*': ['.jpeg', '.jpg', '.png', '.webp'],
        },
        maxFiles: 1,
        maxSize: 10 * 1024 * 1024, // 10MB
    })

    const removeFile = () => {
        setFile(null)
        if (preview) {
            URL.revokeObjectURL(preview)
            setPreview(null)
        }
    }

    const scanMutation = useMutation({
        mutationFn: async () => {
            if (!file) throw new Error('No file selected')

            return scanApi.create({
                image: file,
                category_id: categoryId,
                claim_text: claimText || undefined,
                product_name: productName || undefined,
                brand: brand || undefined,
            })
        },
        onSuccess: (response) => {
            const scanId = response.data.data.id
            toast.success('Scan complete!')
            navigate(`/app/results/${scanId}`)
        },
        onError: (error: any) => {
            const message = error.response?.data?.message || 'Failed to analyze image'
            toast.error(message)
        },
    })

    const handleSubmit = () => {
        if (!file) {
            toast.error('Please upload an image')
            return
        }
        scanMutation.mutate()
    }

    return (
        <>
            <ProcessingOverlay isProcessing={scanMutation.isPending} />

            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="mb-8"
                >
                    <button
                        onClick={() => navigate('/app')}
                        className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        Back to categories
                    </button>
                    <h1 className="text-3xl font-bold mb-2">Scan Label</h1>
                    <p className="text-muted-foreground">
                        Upload a nutrition label photo and we'll analyze it for you
                    </p>
                </motion.div>

                <div className="space-y-6">
                    {/* Dropzone */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <AnimatePresence mode="wait">
                            {!file ? (
                                <motion.div
                                    key="dropzone"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                >
                                    <div
                                        {...getRootProps()}
                                        className={`
                                            relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all
                                            ${isDragActive
                                                ? 'border-primary bg-primary/5'
                                                : 'border-gray-200 dark:border-gray-700 hover:border-primary/50 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                                            }
                                        `}
                                    >
                                        <input {...getInputProps()} />

                                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                            {isDragActive ? (
                                                <Upload className="w-8 h-8 text-primary animate-bounce" />
                                            ) : (
                                                <Camera className="w-8 h-8 text-primary" />
                                            )}
                                        </div>

                                        <h3 className="text-lg font-semibold mb-2">
                                            {isDragActive ? 'Drop it here!' : 'Upload Label Image'}
                                        </h3>
                                        <p className="text-muted-foreground text-sm mb-4">
                                            Drag and drop or click to browse
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Supports JPG, PNG, WebP • Max 10MB
                                        </p>
                                    </div>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="preview"
                                    initial={{ opacity: 0, scale: 0.95 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.95 }}
                                    className="relative rounded-2xl overflow-hidden bg-gray-100 dark:bg-gray-800"
                                >
                                    <img
                                        src={preview!}
                                        alt="Preview"
                                        className="w-full h-64 object-cover"
                                    />
                                    <button
                                        onClick={removeFile}
                                        className="absolute top-3 right-3 w-8 h-8 bg-black/50 hover:bg-black/70 rounded-full flex items-center justify-center text-white transition-colors"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4">
                                        <div className="flex items-center gap-2 text-white">
                                            <ImageIcon className="w-4 h-4" />
                                            <span className="text-sm truncate">{file.name}</span>
                                            <span className="text-xs opacity-75">
                                                ({(file.size / 1024 / 1024).toFixed(2)} MB)
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>

                    {/* Optional fields */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="glass-card p-6 space-y-4"
                    >
                        <h3 className="font-semibold flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-primary" />
                            Optional Details
                        </h3>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Product Name</label>
                                <input
                                    type="text"
                                    value={productName}
                                    onChange={(e) => setProductName(e.target.value)}
                                    placeholder="e.g., Protein Bar"
                                    className="w-full px-4 py-2.5 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Brand</label>
                                <input
                                    type="text"
                                    value={brand}
                                    onChange={(e) => setBrand(e.target.value)}
                                    placeholder="e.g., NutriBar"
                                    className="w-full px-4 py-2.5 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Claims to Verify</label>
                            <textarea
                                value={claimText}
                                onChange={(e) => setClaimText(e.target.value)}
                                placeholder="e.g., high protein, no added sugar, low fat"
                                rows={2}
                                className="w-full px-4 py-2.5 rounded-xl border border-input bg-background focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all outline-none resize-none"
                            />
                            <p className="text-xs text-muted-foreground">
                                We'll also detect claims from the label image
                            </p>
                        </div>
                    </motion.div>

                    {/* Submit button */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        <button
                            onClick={handleSubmit}
                            disabled={!file || scanMutation.isPending}
                            className="w-full py-4 px-6 rounded-xl bg-primary text-primary-foreground font-semibold text-lg hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-3 shadow-lg shadow-primary/25"
                        >
                            <Sparkles className="w-6 h-6" />
                            Analyze Label
                        </button>
                    </motion.div>
                </div>
            </div>
        </>
    )
}
