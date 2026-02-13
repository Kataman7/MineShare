const B2 = require('backblaze-b2');
const fs = require('fs');
const archiver = require('archiver');
const extract = require('extract-zip');

class B2Manager {
  constructor(keyId, appKey, bucketName) {
    this.b2 = new B2({
      applicationKeyId: keyId,
      applicationKey: appKey
    });
    this.bucketName = bucketName;
    this.bucketId = null;
  }

  async authorize() {
    await this.b2.authorize();
    const bucketResponse = await this.b2.listBuckets({ bucketName: this.bucketName });
    this.bucketId = bucketResponse.data.buckets[0].bucketId;
  }

  async checkLock() {
    try {
      const lockFile = await this.b2.downloadFileByName({
        bucketName: this.bucketName,
        fileName: '.lock'
      });
      return {
        locked: true,
        data: JSON.parse(lockFile.data.toString())
      };
    } catch (err) {
      return { locked: false };
    }
  }

  async acquireLock(username) {
    const lockData = {
      locked_by: username,
      since: new Date().toISOString()
    };
    
    const lockBuffer = Buffer.from(JSON.stringify(lockData));
    const uploadUrlResponse = await this.b2.getUploadUrl({ bucketId: this.bucketId });
    
    await this.b2.uploadFile({
      uploadUrl: uploadUrlResponse.data.uploadUrl,
      uploadAuthToken: uploadUrlResponse.data.authorizationToken,
      fileName: '.lock',
      data: lockBuffer
    });
  }

  async releaseLock() {
    const files = await this.b2.listFileNames({
      bucketId: this.bucketId,
      prefix: '.lock'
    });
    
    if (files.data.files.length > 0) {
      await this.b2.deleteFileVersion({
        fileId: files.data.files[0].fileId,
        fileName: '.lock'
      });
    }
  }

  async downloadLatestServer(destPath) {
    const files = await this.b2.listFileNames({
      bucketId: this.bucketId,
      prefix: 'server_'
    });
    
    if (files.data.files.length === 0) {
      return false;
    }

    const latestFile = files.data.files.sort((a, b) => b.uploadTimestamp - a.uploadTimestamp)[0];
    const fileData = await this.b2.downloadFileByName({
      bucketName: this.bucketName,
      fileName: latestFile.fileName
    });
    
    fs.writeFileSync(destPath, fileData.data);
    return true;
  }

  async uploadServer(sourcePath) {
    // Supprimer tous les anciens .zip
    const files = await this.b2.listFileNames({
      bucketId: this.bucketId,
      prefix: 'server_'
    });
    
    for (const file of files.data.files) {
      await this.b2.deleteFileVersion({
        fileId: file.fileId,
        fileName: file.fileName
      });
    }
    
    // Upload le nouveau
    const uploadUrlResponse = await this.b2.getUploadUrl({ bucketId: this.bucketId });
    const fileBuffer = fs.readFileSync(sourcePath);
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    await this.b2.uploadFile({
      uploadUrl: uploadUrlResponse.data.uploadUrl,
      uploadAuthToken: uploadUrlResponse.data.authorizationToken,
      fileName: `server_${timestamp}.zip`,
      data: fileBuffer
    });
  }
}

async function compressDirectory(sourceDir, outPath) {
  const output = fs.createWriteStream(outPath);
  const archive = archiver('zip', { zlib: { level: 9 } });

  return new Promise((resolve, reject) => {
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize();
  });
}

async function extractArchive(zipPath, destDir) {
  await extract(zipPath, { dir: destDir });
}

module.exports = { B2Manager, compressDirectory, extractArchive };
