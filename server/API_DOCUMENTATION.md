# Kodebayar API Documentation

## Overview
REST API untuk integrasi dengan platform Kodebayar untuk mengelola pembelian produk pulsa, paket data, dan layanan lainnya.

## Base URL
```
http://localhost:3000/api
```

## Endpoints

### 1. Get Categories/Menus
Retrieve list of product categories for a specific provider

**Endpoint:**
```
GET /categories
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| provider | string | Yes | Provider name (e.g., TELKOMSEL, INDOSAT, XL, AXIS) |
| phoneNumber | string | Yes | Customer phone number |
| referer | string | No | Referer path (auto-generated from provider in lowercase if not provided) |

**Example Request:**
```bash
curl -X GET "http://localhost:3000/api/categories?provider=TELKOMSEL&phoneNumber=082350273333"
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "count": 5,
    "items": [
      {
        "id": "menu_1",
        "name": "Pulsa Reguler"
      },
      {
        "id": "menu_2",
        "name": "Paket Data"
      }
    ]
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "phoneNumber is required"
}
```

---

### 2. Get Products
Retrieve list of products for a specific category

**Endpoint:**
```
GET /products
```

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| provider | string | Yes | Provider name |
| phoneNumber | string | Yes | Customer phone number |
| categoryId | string | Yes | Category ID from categories endpoint |
| referer | string | No | Referer path (auto-generated from provider in lowercase if not provided) |

**Example Request:**
```bash
curl -X GET "http://localhost:3000/api/products?provider=TELKOMSEL&phoneNumber=082350273333&categoryId=menu_1"
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "count": 12,
    "items": [
      {
        "title": "Pulsa Reguler 5000",
        "description": "Pulsa tetap 5000 untuk semua operator",
        "details": [
          "Masa berlaku 30 hari",
          "Dapat digunakan untuk SMS, telpon, dan data"
        ],
        "terms": "Syarat dan ketentuan berlaku",
        "productInfo": {
          "destination": "Semua",
          "activePeriod": "30 hari",
          "price": "Rp. 5.000"
        },
        "orderParameters": {
          "productCode": "TLK_PULSA_5000",
          "referenceCode": "REF_123",
          "menuId": "menu_1"
        }
      }
    ]
  }
}
```

---

### 3. Create Order
Create a new order for a product

**Endpoint:**
```
POST /orders
```

**Request Body:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| provider | string | Yes | Provider name |
| phoneNumber | string | Yes | Destination phone number |
| productCode | string | Yes | Product code from products endpoint |
| referenceCode | string | Yes | Unique reference code for order tracking |
| categoryId | string | Yes | Category ID |
| referer | string | No | Referer path (auto-generated from provider in lowercase if not provided) |

**Example Request:**
```bash
curl -X POST "http://localhost:3000/api/orders" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "TELKOMSEL",
    "phoneNumber": "082350273333",
    "productCode": "TLK_PULSA_5000",
    "referenceCode": "ORDER_20240513_001",
    "categoryId": "menu_1"
  }'
```

**Response (Success):**
```json
{
  "success": true,
  "data": {
    "paymentCode": "199043151",
    "barcodeUrl": "/api/barcode/199043151",
    "productName": "Paket Internet 1.5 GB",
    "destination": "6282350273333",
    "price": "Rp. 11.000",
    "status": "open"
  }
}
```

**Response (Error):**
```json
{
  "success": false,
  "message": "productCode is required"
}
```

---

### 4. Generate Barcode
Generate barcode image for a payment code

**Endpoint:**
```
GET /barcode/:code
```

**Path Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| code | string | Yes | Payment/order code |

**Example Request:**
```bash
curl -X GET "http://localhost:3000/api/barcode/199043151" \
  -H "Accept: image/png" \
  -o barcode.png
```

**Response (Success):**
- Returns PNG image with status code 200

**Response (Error):**
```json
{
  "success": false,
  "message": "Barcode code is required"
}
```

---

## Error Handling

All error responses follow this format:

```json
{
  "success": false,
  "message": "Error description"
}
```

### Common Error Codes

| Status Code | Description |
|-------------|-------------|
| 400 | Bad Request - Missing or invalid required parameters |
| 500 | Internal Server Error - Server-side processing error |

---

## Response Structure

### Success Response
```json
{
  "success": true,
  "data": { ... }
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message"
}
```

---

## Field Naming Convention

### Query/Body Parameters (camelCase)
- `phoneNumber` - Customer phone number
- `productCode` - Product code
- `referenceCode` - Reference code
- `categoryId` - Category ID
- `paymentCode` - Payment code

### Response Fields (camelCase)
- `productName` - Name of product
- `destination` - Destination number/target
- `price` - Product price
- `status` - Current status
- `barcodeUrl` - URL to barcode endpoint
- `activePeriod` - Active period duration
- `orderParameters` - Order-related parameters

---

## Best Practices

1. **Validation**: Always validate input parameters before sending requests
2. **Error Handling**: Implement proper error handling on client side
3. **Retry Logic**: Implement retry logic for failed requests
4. **Caching**: Cache categories and products list to reduce API calls
5. **Reference Code**: Use unique reference codes for tracking orders
6. **Rate Limiting**: Implement rate limiting on client side to avoid throttling

---

## Example Flow

```
1. Get Categories
   GET /categories?provider=TELKOMSEL&phoneNumber=082350273333
   
2. Get Products
   GET /products?provider=TELKOMSEL&phoneNumber=082350273333&categoryId=menu_1
   
3. Create Order
   POST /orders
   {
     "provider": "TELKOMSEL",
     "phoneNumber": "082350273333",
     "productCode": "TLK_PULSA_5000",
     "referenceCode": "ORDER_20240513_001",
     "categoryId": "menu_1"
   }
   
4. Generate Barcode (Optional)
   GET /barcode/199043151
```

---

## Support

For issues or questions, please contact the development team.

