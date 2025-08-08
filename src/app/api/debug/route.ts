import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    console.log('Debug endpoint called');
    
    const formData = await request.formData();
    const video = formData.get('video') as File;
    const logo = formData.get('logo') as File;
    const marginX = formData.get('marginX') as string;
    const marginY = formData.get('marginY') as string;

    console.log('Received data:', {
      video: video ? `${video.name} (${video.size} bytes)` : 'null',
      logo: logo ? `${logo.name} (${logo.size} bytes)` : 'null',
      marginX,
      marginY
    });

    if (!video || !logo) {
      console.log('Missing video or logo');
      return NextResponse.json(
        { error: 'Video and logo files are required' },
        { status: 400 }
      );
    }

    // Just return success with file info
    return NextResponse.json({
      message: 'Debug endpoint received files successfully',
      videoName: video.name,
      videoSize: video.size,
      videoType: video.type,
      logoName: logo.name,
      logoSize: logo.size,
      logoType: logo.type,
      marginX,
      marginY,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json(
      { error: 'Debug endpoint failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    );
  }
}