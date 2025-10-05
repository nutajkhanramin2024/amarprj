import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import sharp from 'sharp'
import path from 'path'
import { promises as fs } from 'fs'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const formData = await request.formData()
    const uploadType = formData.get('type') as string // 'post' or 'avatar'
    const imageFile = formData.get('image') as File

    if (!imageFile) {
      return NextResponse.json(
        { error: 'No image file provided' },
        { status: 400 }
      )
    }

    // Validate file type by MIME type and extension
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png']
    const fileName = imageFile.name.toLowerCase()
    const allowedExtensions = ['.jpg', '.jpeg', '.png']
    const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext))
    
    console.log('File validation:', {
      name: imageFile.name,
      type: imageFile.type,
      size: imageFile.size,
      hasValidExtension
    })
    
    if (!allowedTypes.includes(imageFile.type) && !hasValidExtension) {
      console.error('Invalid file type:', imageFile.type, 'File name:', imageFile.name)
      return NextResponse.json(
        { error: `Invalid file type: ${imageFile.type}. Only PNG, JPG, and JPEG files are allowed.` },
        { status: 400 }
      )
    }
    
    // Additional validation: if MIME type is missing or generic, check extension
    if ((imageFile.type === '' || imageFile.type === 'application/octet-stream') && !hasValidExtension) {
      console.error('Unknown file type with invalid extension:', imageFile.name)
      return NextResponse.json(
        { error: 'Invalid file type. Only PNG, JPG, and JPEG files are allowed.' },
        { status: 400 }
      )
    }

    // Validate file size (10MB)
    if (imageFile.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File size too large. Maximum 10MB allowed.' },
        { status: 400 }
      )
    }

    // Generate unique filename
    const fileId = uuidv4()
    // Always use .jpg extension since we convert to JPEG
    const filename = `${fileId}.jpg`
    
    // Determine upload directory based on type
    const uploadDir = uploadType === 'avatar' ? 'public/uploads/avatars' : 'public/uploads/posts'
    const uploadPath = path.join(process.cwd(), uploadDir)
    const filepath = path.join(uploadPath, filename)

    // Ensure upload directory exists
    try {
      await fs.mkdir(uploadPath, { recursive: true })
    } catch (error) {
      // Directory might already exist, which is fine
    }

    // Convert File to Buffer
    const arrayBuffer = await imageFile.arrayBuffer()
    const fileBuffer = Buffer.from(arrayBuffer)

    // Validate that we have a valid image buffer
    if (!fileBuffer || fileBuffer.length === 0) {
      return NextResponse.json(
        { error: 'Invalid image file' },
        { status: 400 }
      )
    }

    // Process image with Sharp
    let processedImage: Buffer
    
    try {
      console.log('Processing image with Sharp...')
      
      // First, try to validate the image format
      const metadata = await sharp(fileBuffer).metadata()
      console.log('Image metadata:', metadata)
      
      if (!metadata.format || !['jpeg', 'jpg', 'png'].includes(metadata.format)) {
        return NextResponse.json(
          { error: `Unsupported image format: ${metadata.format}. Only PNG, JPG, and JPEG are allowed.` },
          { status: 400 }
        )
      }
      
      if (uploadType === 'avatar') {
        // For avatars: resize to 200x200, optimize
        processedImage = await sharp(fileBuffer)
          .resize(200, 200, { 
            fit: 'cover',
            position: 'center' 
          })
          .jpeg({ 
            quality: 90,
            progressive: true 
          })
          .toBuffer()
      } else {
        // For posts: max width 800px, maintain aspect ratio
        processedImage = await sharp(fileBuffer)
          .resize(800, null, { 
            fit: 'inside',
            withoutEnlargement: true 
          })
          .jpeg({ 
            quality: 85,
            progressive: true 
          })
          .toBuffer()
      }
      
      console.log('Image processing completed successfully')
    } catch (sharpError) {
      console.error('Sharp processing error:', sharpError)
      return NextResponse.json(
        { error: 'Failed to process image. Please ensure the file is a valid PNG, JPG, or JPEG image.' },
        { status: 400 }
      )
    }

    // Save the processed image
    await fs.writeFile(filepath, processedImage)

    // Return the public URL
    const publicUrl = `/uploads/${uploadType === 'avatar' ? 'avatars' : 'posts'}/${filename}`

    return NextResponse.json({
      success: true,
      url: publicUrl,
      filename: filename,
      type: uploadType,
    })

  } catch (error) {
    console.error('Upload error:', error)
    return NextResponse.json(
      { error: 'Failed to upload image' },
      { status: 500 }
    )
  }
}
