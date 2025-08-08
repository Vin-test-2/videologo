import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';

// Set FFmpeg path to the static binary
ffmpeg.setFfmpegPath(ffmpegStatic);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const video = formData.get('video') as File;
    const logo = formData.get('logo') as File;
    const marginX = formData.get('marginX') as string;
    const marginY = formData.get('marginY') as string;

    if (!video || !logo) {
      return NextResponse.json(
        { error: 'Video and logo files are required' },
        { status: 400 }
      );
    }

    // Create temporary directory
    const tempDir = join(tmpdir(), 'video-processor');
    await mkdir(tempDir, { recursive: true });

    // Generate unique filenames
    const videoId = Math.random().toString(36).substr(2, 9);
    const videoPath = join(tempDir, `${videoId}_input.mp4`);
    const logoPath = join(tempDir, `${videoId}_logo.png`);
    const outputPath = join(tempDir, `${videoId}_output.mp4`);

    // Save video file
    const videoBuffer = Buffer.from(await video.arrayBuffer());
    await writeFile(videoPath, videoBuffer);

    // Save logo file
    const logoBuffer = Buffer.from(await logo.arrayBuffer());
    await writeFile(logoPath, logoBuffer);

    // Process video with FFmpeg - corrected syntax
    await new Promise<void>((resolve, reject) => {
      const command = ffmpeg(videoPath);
      
      // Add logo overlay with proper syntax
      command
        .input(logoPath)
        .outputOptions([
          '-filter_complex', `[1:v]format=rgba,colorchannelmixer=aa=0.7[logo];[0:v][logo]overlay=${marginX || 33}:${marginY || 20}`,
          '-c:v', 'libx264',
          '-preset', 'ultrafast',
          '-c:a', 'copy',
          '-movflags', '+faststart'
        ])
        .on('start', (commandLine) => {
          console.log('FFmpeg command:', commandLine);
        })
        .on('progress', (progress) => {
          console.log('Processing progress:', progress.percent);
        })
        .on('end', () => {
          console.log('Video processing completed');
          resolve();
        })
        .on('error', (err) => {
          console.error('FFmpeg error:', err);
          reject(err);
        })
        .save(outputPath);
    });

    // Read the processed video
    const processedVideoBuffer = await readFile(outputPath);

    // Clean up temporary files
    try {
      await unlink(videoPath);
      await unlink(logoPath);
      await unlink(outputPath);
    } catch (cleanupError) {
      console.warn('Cleanup warning:', cleanupError);
    }

    // Return the processed video
    return new NextResponse(processedVideoBuffer, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="processed_${video.name}"`,
      },
    });

  } catch (error) {
    console.error('Video processing error:', error);
    return NextResponse.json(
      { error: 'Failed to process video', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}

// Helper function to read file
async function readFile(path: string): Promise<Buffer> {
  const { promises: fs } = await import('fs');
  return await fs.readFile(path);
}