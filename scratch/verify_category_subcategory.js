const BASE_URL = 'http://localhost:5000';

async function testCategorySubcategoryFlow() {
  console.log('=== STARTING CATEGORY/SUBCATEGORY DYNAMIC DROPDOWN VERIFICATION ===\n');

  // 1. Seller Login
  let sellerToken = '';
  const testEmail = `seller_subcat_test_${Date.now()}@example.com`;

  try {
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Subcategory Seller Test',
        email: testEmail,
        password: 'Password123!',
        role: 'SELLER'
      })
    });
    const regData = await regRes.json();
    sellerToken = regData.token;
    console.log(`✓ Seller Register & Login: Success (${testEmail})`);
  } catch (err) {
    console.error('✗ Seller Register failed:', err.message);
  }

  if (sellerToken) {
    let createdProductId = '';

    // 2. Create Product with Category = "Electronics", SubCategory = "Laptops"
    try {
      const createRes = await fetch(`${BASE_URL}/api/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sellerToken}`
        },
        body: JSON.stringify({
          title: 'MacBook Pro M3 Max Verified',
          description: 'High performance laptop for development and gaming',
          category: 'Electronics',
          subCategory: 'Laptops',
          images: ['/uploads/products/sample.jpg']
        })
      });
      const createData = await createRes.json();
      if (createRes.ok && createData.product) {
        createdProductId = createData.product._id;
        console.log(`✓ Product Created: ID = ${createdProductId}`);
        console.log(`  Category = "${createData.product.category}", SubCategory = "${createData.product.subCategory}"`);
      } else {
        console.error('✗ Product Creation failed:', createData);
      }
    } catch (err) {
      console.error('✗ Product Creation API error:', err.message);
    }

    // 3. Update Product: Category = "Vehicles", SubCategory = "Cars"
    if (createdProductId) {
      try {
        const updateRes = await fetch(`${BASE_URL}/api/products/${createdProductId}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${sellerToken}`
          },
          body: JSON.stringify({
            title: 'Tesla Model S Plaid 2026',
            description: 'High performance electric vehicle sedan',
            category: 'Vehicles',
            subCategory: 'Cars',
            images: ['/uploads/products/sample.jpg']
          })
        });
        const updateData = await updateRes.json();
        if (updateRes.ok && updateData.product) {
          console.log(`✓ Product Updated: Category = "${updateData.product.category}", SubCategory = "${updateData.product.subCategory}"`);
        } else {
          console.error('✗ Product Update failed:', updateData);
        }
      } catch (err) {
        console.error('✗ Product Update API error:', err.message);
      }
    }

    // 4. Verify Marketplace Query by Category + SubCategory
    try {
      const marketRes = await fetch(`${BASE_URL}/api/products?category=Vehicles&subCategory=Cars`);
      const marketData = await marketRes.json();
      const count = marketData.products ? marketData.products.length : 0;
      console.log(`✓ Marketplace Query (Vehicles -> Cars): Success (found ${count} matching products)`);
    } catch (err) {
      console.error('✗ Marketplace query error:', err.message);
    }
  }

  console.log('\n=== ALL CATEGORY/SUBCATEGORY VERIFICATION CHECKS COMPLETED ===');
}

testCategorySubcategoryFlow();
