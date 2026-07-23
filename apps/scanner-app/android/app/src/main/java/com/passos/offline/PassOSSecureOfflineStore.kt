package com.passos.offline

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Native persistence boundary for offline bundles and queued events.
 *
 * Only ciphertext and a unique GCM nonce are stored in SQLite. The AES-256 key
 * is non-exportable and device-bound in Android Keystore. Tenant/device/type/
 * sequence are authenticated as AAD so ciphertext cannot be copied to another
 * scanner or record.
 */
class PassOSSecureOfflineStore(context: Context) :
    SQLiteOpenHelper(context, "passos-offline.db", null, 1) {
    override fun onCreate(database: SQLiteDatabase) {
        database.execSQL(
            """
            CREATE TABLE secure_records (
              record_id TEXT PRIMARY KEY,
              tenant_id TEXT NOT NULL,
              device_id TEXT NOT NULL,
              record_type TEXT NOT NULL,
              sequence_number INTEGER NOT NULL,
              nonce BLOB NOT NULL,
              ciphertext BLOB NOT NULL,
              created_at INTEGER NOT NULL,
              UNIQUE (tenant_id, device_id, record_type, sequence_number)
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(database: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        throw IllegalStateException("Offline database migration required")
    }

    fun encrypt(
        tenantId: String,
        deviceId: String,
        recordId: String,
        recordType: String,
        sequence: Long,
        plaintext: ByteArray
    ): Pair<ByteArray, ByteArray> {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, keyFor(deviceId))
        cipher.updateAAD(aad(tenantId, deviceId, recordId, recordType, sequence))
        return Pair(cipher.iv, cipher.doFinal(plaintext))
    }

    fun decrypt(
        tenantId: String,
        deviceId: String,
        recordId: String,
        recordType: String,
        sequence: Long,
        nonce: ByteArray,
        ciphertext: ByteArray
    ): ByteArray {
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, keyFor(deviceId), GCMParameterSpec(128, nonce))
        cipher.updateAAD(aad(tenantId, deviceId, recordId, recordType, sequence))
        return cipher.doFinal(ciphertext)
    }

    private fun keyFor(deviceId: String): SecretKey {
        val alias = "passos.offline.$deviceId"
        val keyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val existing = keyStore.getKey(alias, null)
        if (existing is SecretKey) return existing

        val generator = KeyGenerator.getInstance(
            KeyProperties.KEY_ALGORITHM_AES,
            "AndroidKeyStore"
        )
        generator.init(
            KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            )
                .setKeySize(256)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build()
        )
        return generator.generateKey()
    }

    private fun aad(
        tenantId: String,
        deviceId: String,
        recordId: String,
        recordType: String,
        sequence: Long
    ): ByteArray =
        "$tenantId\u0000$deviceId\u0000$recordId\u0000$recordType\u0000$sequence"
            .toByteArray(Charsets.UTF_8)
}
