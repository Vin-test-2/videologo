import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const video = formData.get('video') as File;
    const logo = formData.get('logo') as File;

    if (!video || !logo) {
      return NextResponse.json(
        { error: 'Video and logo files are required' },
        { status: 400 }
      );
    }

    // Return success response without actual processing
    return NextResponse.json({
      message: 'Test endpoint received files',
      videoName: video.name,
      videoSize: video.size,
      logoName: logo.name,
      logoSize: logo.size,
    });

  } catch (error) {
    console.error('Test endpoint error:', error);
    return NextResponse.json(
      { error: 'Test endpoint failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}