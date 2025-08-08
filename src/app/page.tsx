'use client';

import { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Upload, Video, Image, Download, Trash2, Play } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface VideoFile {
  file: File;
  id: string;
  preview?: string;
  processed?: boolean;
  processedUrl?: string;
  progress?: number;
}

interface LogoFile {
  file: File;
  id: string;
  preview?: string;
}

export default function VideoProcessor() {
  const [videos, setVideos] = useState<VideoFile[]>([]);
  const [logo, setLogo] = useState<LogoFile | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentProcessingIndex, setCurrentProcessingIndex] = useState(0);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    const newVideos = files.map(file => ({
      file,
      id: Math.random().toString(36).substr(2, 9),
      preview: URL.createObjectURL(file),
      processed: false,
      progress: 0
    }));
    setVideos(prev => [...prev, ...newVideos]);
    toast({
      title: "Videos uploaded",
      description: `${files.length} video(s) added to the queue`,
    });
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setLogo({
        file,
        id: Math.random().toString(36).substr(2, 9),
        preview: URL.createObjectURL(file)
      });
      toast({
        title: "Logo uploaded",
        description: "Logo has been selected for processing",
      });
    }
  };

  const removeVideo = (id: string) => {
    setVideos(prev => prev.filter(v => v.id !== id));
  };

  const removeLogo = () => {
    setLogo(null);
  };

  const processVideos = async () => {
    if (videos.length === 0) {
      toast({
        title: "No videos",
        description: "Please upload at least one video",
        variant: "destructive",
      });
      return;
    }

    if (!logo) {
      toast({
        title: "No logo",
        description: "Please upload a logo",
        variant: "destructive",
      });
      return;
    }

    setIsProcessing(true);
    setCurrentProcessingIndex(0);

    try {
      for (let i = 0; i < videos.length; i++) {
        setCurrentProcessingIndex(i);
        const video = videos[i];
        
        // Create form data
        const formData = new FormData();
        formData.append('video', video.file);
        formData.append('logo', logo.file);
        formData.append('marginX', '33');
        formData.append('marginY', '20');

        // Simulate progress updates
        const progressInterval = setInterval(() => {
          setVideos(prev => prev.map(v => 
            v.id === video.id 
              ? { ...v, progress: Math.min((v.progress || 0) + 10, 90) }
              : v
          ));
        }, 200);

        // Upload and process
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout
        
        const response = await fetch('/api/process-video-simple', {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);

        clearInterval(progressInterval);

        if (response.ok) {
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          
          setVideos(prev => prev.map(v => 
            v.id === video.id 
              ? { ...v, processed: true, processedUrl: url, progress: 100 }
              : v
          ));

          toast({
            title: "Video processed",
            description: `Video ${i + 1} of ${videos.length} completed successfully`,
          });
        } else {
          const errorResult = await response.json();
          throw new Error(errorResult.error || 'Processing failed');
        }
      }

      toast({
        title: "Processing complete",
        description: "All videos have been processed successfully",
      });
    } catch (error) {
      toast({
        title: "Processing failed",
        description: "An error occurred while processing videos",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
      setCurrentProcessingIndex(0);
    }
  };

  const downloadVideo = (video: VideoFile) => {
    if (video.processedUrl) {
      const a = document.createElement('a');
      a.href = video.processedUrl;
      a.download = `processed_${video.file.name}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold">Video Logo Processor</h1>
          <p className="text-muted-foreground">
            Upload vertical videos and a logo to add the logo to the top-left corner of each video
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Video Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5" />
                Upload Videos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-pointer hover:border-muted-foreground/50 transition-colors"
                onClick={() => videoInputRef.current?.click()}
              >
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium mb-2">Drop videos here or click to upload</p>
                <p className="text-sm text-muted-foreground">
                  Support for multiple vertical videos (MP4, MOV, AVI)
                </p>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </div>

              {videos.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold">Uploaded Videos ({videos.length})</h3>
                  <div className="max-h-64 overflow-y-auto space-y-2">
                    {videos.map((video, index) => (
                      <div key={video.id} className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                        <div className="relative">
                          {video.preview && (
                            <video
                              src={video.preview}
                              className="w-16 h-16 object-cover rounded"
                              preload="metadata"
                            />
                          )}
                          {video.processed && (
                            <Badge className="absolute -top-2 -right-2" variant="default">
                              Processed
                            </Badge>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{video.file.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(video.file.size / 1024 / 1024).toFixed(2)} MB
                          </p>
                          {video.progress !== undefined && video.progress > 0 && (
                            <div className="mt-1">
                              <Progress value={video.progress} className="h-1" />
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {video.processed && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => downloadVideo(video)}
                            >
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removeVideo(video.id)}
                            disabled={isProcessing}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Logo Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Image className="h-5 w-5" alt="" />
                Upload Logo
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center cursor-pointer hover:border-muted-foreground/50 transition-colors"
                onClick={() => logoInputRef.current?.click()}
              >
                <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <p className="text-lg font-medium mb-2">Drop logo here or click to upload</p>
                <p className="text-sm text-muted-foreground">
                  PNG, JPG, or SVG (will be placed at X: 33px, Y: 20px)
                </p>
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>

              {logo && (
                <div className="space-y-3">
                  <h3 className="font-semibold">Uploaded Logo</h3>
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                    <div className="relative">
                      {logo.preview && (
                        <img
                          src={logo.preview}
                          alt="Uploaded logo"
                          className="w-16 h-16 object-contain rounded"
                        />
                      )}
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium truncate">{logo.file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {(logo.file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Position: Top-left (X: 33px, Y: 20px)
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={removeLogo}
                      disabled={isProcessing}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              <div className="pt-4">
                <Button
                  onClick={processVideos}
                  disabled={videos.length === 0 || !logo || isProcessing}
                  className="w-full"
                  size="lg"
                >
                  {isProcessing ? (
                    <>
                      <Play className="h-4 w-4 mr-2 animate-spin" />
                      Processing {currentProcessingIndex + 1} of {videos.length}...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Process {videos.length} Video{videos.length !== 1 ? 's' : ''}
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}