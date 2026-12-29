package com.gestionstages.backend.storage;

import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

@Component
@ConditionalOnProperty(name = "app.storage.type", havingValue = "s3")
public class S3StorageService implements StorageService {
  private final S3Client client;
  private final String bucket;

  public S3StorageService(
      @Value("${app.storage.region}") String region,
      @Value("${app.storage.bucket}") String bucket) {
    if (bucket.isBlank()) throw new IllegalArgumentException("AWS_S3_BUCKET requis");
    this.bucket = bucket;
    client = S3Client.builder().region(Region.of(region)).build();
  }

  private void validate(String key) {
    if (!key.matches("[a-f0-9-]{36}\\.pdf"))
      throw new IllegalArgumentException("Reference de fichier invalide");
  }

  @Override
  public void put(String key, byte[] content) {
    validate(key);
    client.putObject(
        b -> b.bucket(bucket).key(key).contentType("application/pdf"),
        RequestBody.fromBytes(content));
  }

  @Override
  public byte[] read(String key) {
    validate(key);
    return client.getObjectAsBytes(b -> b.bucket(bucket).key(key)).asByteArray();
  }

  @Override
  public void delete(String key) {
    validate(key);
    client.deleteObject(b -> b.bucket(bucket).key(key));
  }

  @PreDestroy
  public void close() {
    client.close();
  }
}
