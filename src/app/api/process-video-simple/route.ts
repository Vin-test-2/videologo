import { NextRequest, NextResponse } from 'next/server';
import { writeFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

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
    const tempDir = join(tmpdir(), 'video-processor-test');
    await mkdir(tempDir, { recursive: true });

    // Generate unique filenames
    const videoId = Math.random().toString(36).substr(2, 9);
    const videoPath = join(tempDir, `${videoId}_input.mp4`);
    const logoPath = join(tempDir, `${videoId}_logo.png`);

    // Save video file
    const videoBuffer = Buffer.from(await video.arrayBuffer());
    await writeFile(videoPath, videoBuffer);

    // Save logo file
    const logoBuffer = Buffer.from(await logo.arrayBuffer());
    await writeFile(logoPath, logoBuffer);

    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Read the original video back (simulating processed video)
    const { promises: fs } = await import('fs');
    const processedVideoBuffer = await fs.readFile(videoPath);

    // Clean up temporary files
    try {
      await unlink(videoPath);
      await unlink(logoPath);
    } catch (cleanupError) {
      console.warn('Cleanup warning:', cleanupError);
    }

    // Return the video with a different name to simulate processing
    return new NextResponse(processedVideoBuffer, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': `attachment; filename="processed_${video.name}"`,
      },
    });

  } catch (error) {
    console.error('Video processing test error:', error);
    return NextResponse.json(
      { error: 'Failed to process video', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}