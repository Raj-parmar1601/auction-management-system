/**
 * Phase 9 — Comprehensive Automated Test Suite
 * Notification & Activity Management Integration & Security Tests
 */

const BASE_URL = 'http://localhost:5000/api';

let passed = 0;
let failed = 0;

function assert(condition, message, details = '') {
  if (condition) {
    console.log(`✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`❌ FAIL: ${message} ${details ? `(${details})` : ''}`);
    failed++;
  }
}

async function runTests() {
  console.log('=== PHASE 9 NOTIFICATION & ACTIVITY MANAGEMENT TESTS ===\n');

  try {
    const rand = Math.floor(Math.random() * 1000000);

    // 1. Setup Users
    // Seller A
    const sellerARes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Seller Nine ${rand}`,
        email: `seller_nine_${rand}@example.com`,
        password: 'password123',
        role: 'SELLER',
        phone: '9876500001',
        city: 'Bengaluru',
        state: 'Karnataka',
      }),
    });
    const sellerAData = await sellerARes.json();
    const tokenSellerA = sellerAData.token;
    const sellerAId = sellerAData.user?.id || sellerAData.user?._id;

    // Buyer 1
    const buyer1Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Nine One ${rand}`,
        email: `buyer_nine_1_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876500002',
        city: 'Bengaluru',
        state: 'Karnataka',
      }),
    });
    const buyer1Data = await buyer1Res.json();
    const tokenBuyer1 = buyer1Data.token;
    const buyer1Id = buyer1Data.user?.id || buyer1Data.user?._id;

    // Buyer 2
    const buyer2Res = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `Buyer Nine Two ${rand}`,
        email: `buyer_nine_2_${rand}@example.com`,
        password: 'password123',
        role: 'BUYER',
        phone: '9876500003',
        city: 'Bengaluru',
        state: 'Karnataka',
      }),
    });
    const buyer2Data = await buyer2Res.json();
    const tokenBuyer2 = buyer2Data.token;
    const buyer2Id = buyer2Data.user?.id || buyer2Data.user?._id;

    // Admin
    const adminRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@auction.com',
        password: 'Admin@12345',
      }),
    });
    const adminData = await adminRes.json();
    const tokenAdmin = adminData.token;
    const adminId = adminData.user?.id || adminData.user?._id;

    // -------------------------------------------------------------
    // Test 1: Unauthenticated user cannot fetch notifications -> 401
    // -------------------------------------------------------------
    const unauthNotifsRes = await fetch(`${BASE_URL}/notifications`);
    assert(unauthNotifsRes.status === 401, 'Guest cannot retrieve notifications (HTTP 401)');

    // -------------------------------------------------------------
    // Test 2: Authenticated user gets empty notification list initially
    // -------------------------------------------------------------
    const initBuyerNotifsRes = await fetch(`${BASE_URL}/notifications`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const initBuyerNotifs = await initBuyerNotifsRes.json();
    assert(initBuyerNotifsRes.status === 200, 'Authenticated user can retrieve notifications (HTTP 200)');
    assert(Array.isArray(initBuyerNotifs.notifications), 'Response contains notifications array');
    assert(typeof initBuyerNotifs.unreadCount === 'number', 'Response contains unreadCount integer');

    // -------------------------------------------------------------
    // Test 3: Unread Count Endpoint
    // -------------------------------------------------------------
    const unreadCountRes = await fetch(`${BASE_URL}/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const unreadCountData = await unreadCountRes.json();
    assert(unreadCountRes.status === 200, 'Unread count endpoint accessible (HTTP 200)');
    assert(unreadCountData.unreadCount === 0, 'Initial unread count is 0');

    // -------------------------------------------------------------
    // Test 4: Product Submission & Approval Notifications
    // -------------------------------------------------------------
    const prodRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Notification Test Camera ${rand}`,
        description: 'High end camera for notification testing.',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Bengaluru, India',
        images: ['/uploads/products/camera.jpg'],
      }),
    });
    const prod = (await prodRes.json()).product;

    // Seller submits product
    await fetch(`${BASE_URL}/products/${prod._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Admin should have received a notification for new product submission
    const adminNotifsRes = await fetch(`${BASE_URL}/notifications?type=SYSTEM`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const adminNotifs = await adminNotifsRes.json();
    assert(
      adminNotifs.notifications.some((n) => n.referenceId === prod._id || n.message.includes(prod.title)),
      'Admin receives notification for pending product review'
    );

    // Admin rejects product
    await fetch(`${BASE_URL}/admin/products/${prod._id}/reject`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({
        rejectionReason: 'Please upload higher resolution photos of the serial number.',
      }),
    });

    // Seller receives PRODUCT_REJECTED notification
    const sellerRejNotifs = await (
      await fetch(`${BASE_URL}/notifications?type=PRODUCT_REJECTED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(
      sellerRejNotifs.notifications.some((n) => n.type === 'PRODUCT_REJECTED' && n.message.includes('rejected')),
      'Seller receives PRODUCT_REJECTED notification with reason'
    );

    // Seller resubmits and Admin approves product
    await fetch(`${BASE_URL}/products/${prod._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${prod._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    // Seller receives PRODUCT_APPROVED notification
    const sellerApprNotifs = await (
      await fetch(`${BASE_URL}/notifications?type=PRODUCT_APPROVED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(
      sellerApprNotifs.notifications.some((n) => n.type === 'PRODUCT_APPROVED' && n.message.includes('approved')),
      'Seller receives PRODUCT_APPROVED notification'
    );

    // -------------------------------------------------------------
    // Test 5: Bidding & Outbid Notifications
    // -------------------------------------------------------------
    // Create Live Auction
    const liveStart = new Date(Date.now() - 3600 * 1000).toISOString();
    const liveEnd = new Date(Date.now() + 3600 * 24 * 1000).toISOString();
    const aucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: prod._id,
        title: `Camera Auction ${rand}`,
        description: 'Official bidding listing.',
        startingPrice: 10000,
        bidIncrement: 1000,
        reservePrice: 15000,
        startDate: liveStart,
        endDate: liveEnd,
      }),
    });
    const auc = (await aucRes.json()).auction;
    await fetch(`${BASE_URL}/auctions/${auc._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Buyer 1 places initial bid (10,000)
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: auc._id,
        amount: 10000,
      }),
    });

    // Verify Buyer 1 gets BID_PLACED notification
    const buyer1BidsNotif = await (
      await fetch(`${BASE_URL}/notifications?type=BID_PLACED`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyer1BidsNotif.notifications.length > 0, 'Buyer receives BID_PLACED confirmation notification');

    // Verify Seller receives BID_PLACED notification
    const sellerBidNotif = await (
      await fetch(`${BASE_URL}/notifications?type=BID_PLACED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerBidNotif.notifications.length > 0, 'Seller receives notification for new bid placed on auction');

    // Buyer 2 places higher bid (11,000) -> Buyer 1 gets OUTBID notification
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        auctionId: auc._id,
        amount: 11000,
      }),
    });

    const buyer1OutbidNotif = await (
      await fetch(`${BASE_URL}/notifications?type=OUTBID`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyer1OutbidNotif.notifications.length > 0, "Previous highest bidder receives OUTBID notification");
    assert(
      buyer1OutbidNotif.notifications[0].title.includes('Outbid'),
      "Outbid notification has clear title"
    );

    // -------------------------------------------------------------
    // Test 6: Auction Resolution Notifications (AUCTION_WON, AUCTION_LOST, AUCTION_ENDED)
    // -------------------------------------------------------------
    // Create Quick Ending Auction
    const quickProdRes = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        title: `Ending Soon Item ${rand}`,
        description: 'Item for testing auction completion notifications.',
        category: 'Electronics',
        condition: 'NEW',
        location: 'Delhi, India',
        images: ['/uploads/products/item.jpg'],
      }),
    });
    const quickProd = (await quickProdRes.json()).product;
    await fetch(`${BASE_URL}/products/${quickProd._id}/submit`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    await fetch(`${BASE_URL}/admin/products/${quickProd._id}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });

    const quickStart = new Date(Date.now() - 3600 * 2000).toISOString();
    const quickEnd = new Date(Date.now() + 2000).toISOString(); // ends in 2s
    const quickAucRes = await fetch(`${BASE_URL}/auctions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        productId: quickProd._id,
        title: `Quick Ending Auction ${rand}`,
        description: 'Testing winner resolution notifications.',
        startingPrice: 20000,
        bidIncrement: 1000,
        reservePrice: 22000,
        startDate: quickStart,
        endDate: quickEnd,
      }),
    });
    const quickAuc = (await quickAucRes.json()).auction;
    await fetch(`${BASE_URL}/auctions/${quickAuc._id}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });

    // Buyer 2 bids 21,000
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer2}`,
      },
      body: JSON.stringify({
        auctionId: quickAuc._id,
        amount: 21000,
      }),
    });

    // Buyer 1 bids 25,000 (exceeds reserve 22,000)
    await fetch(`${BASE_URL}/bids`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        auctionId: quickAuc._id,
        amount: 25000,
      }),
    });

    // Wait 3 seconds for auction to expire
    await new Promise((r) => setTimeout(r, 3000));

    // Trigger sync
    await fetch(`${BASE_URL}/auctions/${quickAuc._id}`);

    // Check Buyer 1 received AUCTION_WON notification
    const buyer1WonNotif = await (
      await fetch(`${BASE_URL}/notifications?type=AUCTION_WON`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyer1WonNotif.notifications.length > 0, 'Winning buyer receives AUCTION_WON notification');

    // Check Buyer 2 received AUCTION_LOST notification
    const buyer2LostNotif = await (
      await fetch(`${BASE_URL}/notifications?type=AUCTION_LOST`, {
        headers: { Authorization: `Bearer ${tokenBuyer2}` },
      })
    ).json();
    assert(buyer2LostNotif.notifications.length > 0, 'Losing buyer receives AUCTION_LOST notification');

    // Check Seller received AUCTION_ENDED notification
    const sellerEndedNotif = await (
      await fetch(`${BASE_URL}/notifications?type=AUCTION_ENDED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerEndedNotif.notifications.length > 0, 'Seller receives AUCTION_ENDED notification');

    // -------------------------------------------------------------
    // Test 7: Deal / Transaction Notifications
    // -------------------------------------------------------------
    // Create Transaction from ended auction
    const createTrxRes = await fetch(`${BASE_URL}/admin/transactions/from-auction/${quickAuc._id}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    const trxData = await createTrxRes.json();
    const trx = trxData.transaction;
    assert(createTrxRes.status === 201, 'Admin generates transaction deal record');

    // Check Buyer & Seller TRANSACTION_CREATED notifications
    const buyerTrxCreated = await (
      await fetch(`${BASE_URL}/notifications?type=TRANSACTION_CREATED`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyerTrxCreated.notifications.length > 0, 'Buyer receives TRANSACTION_CREATED notification');

    const sellerTrxCreated = await (
      await fetch(`${BASE_URL}/notifications?type=TRANSACTION_CREATED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerTrxCreated.notifications.length > 0, 'Seller receives TRANSACTION_CREATED notification');

    // Transition Transaction to CONFIRMED
    await fetch(`${BASE_URL}/transactions/${trx._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({ transactionStatus: 'CONFIRMED' }),
    });

    const buyerTrxConfirmed = await (
      await fetch(`${BASE_URL}/notifications?type=TRANSACTION_CONFIRMED`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyerTrxConfirmed.notifications.length > 0, 'Buyer receives TRANSACTION_CONFIRMED notification');

    // Transition Transaction to COMPLETED
    await fetch(`${BASE_URL}/transactions/${trx._id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({ transactionStatus: 'COMPLETED' }),
    });

    const buyerTrxCompleted = await (
      await fetch(`${BASE_URL}/notifications?type=TRANSACTION_COMPLETED`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyerTrxCompleted.notifications.length > 0, 'Buyer receives TRANSACTION_COMPLETED notification');

    // -------------------------------------------------------------
    // Test 8: Review Notifications
    // -------------------------------------------------------------
    const reviewRes = await fetch(`${BASE_URL}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        transactionId: trx._id,
        rating: 5,
        comment: 'Excellent seller, smooth deal settlement!',
      }),
    });
    assert(reviewRes.status === 201, 'Buyer submits 5-star review for seller');

    const sellerReviewNotif = await (
      await fetch(`${BASE_URL}/notifications?type=REVIEW_RECEIVED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerReviewNotif.notifications.length > 0, 'Seller receives REVIEW_RECEIVED notification');
    assert(sellerReviewNotif.notifications[0].message.includes('5-star'), 'Review notification includes star rating');

    // -------------------------------------------------------------
    // Test 9: Dispute Notifications
    // -------------------------------------------------------------
    const disputeRes = await fetch(`${BASE_URL}/disputes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenBuyer1}`,
      },
      body: JSON.stringify({
        transactionId: trx._id,
        reason: 'PRODUCT_CONDITION_ISSUE',
        description: 'The camera body has minor scratches not mentioned in description.',
      }),
    });
    const dispute = (await disputeRes.json()).dispute;
    assert(disputeRes.status === 201, 'Buyer files dispute for transaction');

    // Counterparty (Seller) receives DISPUTE_RAISED notification
    const sellerDisputeNotif = await (
      await fetch(`${BASE_URL}/notifications?type=DISPUTE_RAISED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerDisputeNotif.notifications.length > 0, 'Accused counterparty receives DISPUTE_RAISED notification');

    // Admin receives DISPUTE_RAISED governance alert
    const adminDisputeNotif = await (
      await fetch(`${BASE_URL}/notifications?type=DISPUTE_RAISED`, {
        headers: { Authorization: `Bearer ${tokenAdmin}` },
      })
    ).json();
    assert(adminDisputeNotif.notifications.length > 0, 'Admin receives DISPUTE_RAISED governance notification');

    // Seller responds to dispute
    await fetch(`${BASE_URL}/disputes/${dispute._id}/respond`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenSellerA}`,
      },
      body: JSON.stringify({
        message: 'The scratches were highlighted in photo 3 of the original listing.',
      }),
    });

    // Buyer receives DISPUTE_RESPONSE notification
    const buyerDisputeResp = await (
      await fetch(`${BASE_URL}/notifications?type=DISPUTE_RESPONSE`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyerDisputeResp.notifications.length > 0, 'Dispute initiator receives DISPUTE_RESPONSE notification');

    // Admin resolves dispute
    await fetch(`${BASE_URL}/admin/disputes/${dispute._id}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({
        decision: 'WARNING_SELLER',
        note: 'Seller should provide even clearer close-up photos for cosmetic imperfections.',
      }),
    });

    // Both buyer and seller receive DISPUTE_RESOLVED notifications
    const buyerResolvedNotif = await (
      await fetch(`${BASE_URL}/notifications?type=DISPUTE_RESOLVED`, {
        headers: { Authorization: `Bearer ${tokenBuyer1}` },
      })
    ).json();
    assert(buyerResolvedNotif.notifications.length > 0, 'Buyer receives DISPUTE_RESOLVED notification');

    const sellerResolvedNotif = await (
      await fetch(`${BASE_URL}/notifications?type=DISPUTE_RESOLVED`, {
        headers: { Authorization: `Bearer ${tokenSellerA}` },
      })
    ).json();
    assert(sellerResolvedNotif.notifications.length > 0, 'Seller receives DISPUTE_RESOLVED notification');

    // -------------------------------------------------------------
    // Test 10: Notification Security & Cross-User Permissions
    // -------------------------------------------------------------
    const targetNotif = buyerResolvedNotif.notifications[0];
    assert(targetNotif, 'Valid notification available for security tests');

    // Buyer 2 attempts to mark Buyer 1's notification as read -> 403
    const crossReadRes = await fetch(`${BASE_URL}/notifications/${targetNotif._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    assert(crossReadRes.status === 403, 'Cross-user mark-as-read rejected (HTTP 403 Forbidden)');

    // Buyer 2 attempts to delete Buyer 1's notification -> 403
    const crossDeleteRes = await fetch(`${BASE_URL}/notifications/${targetNotif._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenBuyer2}` },
    });
    assert(crossDeleteRes.status === 403, 'Cross-user delete notification rejected (HTTP 403 Forbidden)');

    // -------------------------------------------------------------
    // Test 11: Mark Single Notification as Read
    // -------------------------------------------------------------
    const markReadRes = await fetch(`${BASE_URL}/notifications/${targetNotif._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const markReadData = await markReadRes.json();
    assert(markReadRes.status === 200 && markReadData.notification?.isRead === true, 'User marks own notification as read (HTTP 200)');

    // -------------------------------------------------------------
    // Test 12: Mark All Notifications as Read
    // -------------------------------------------------------------
    const markAllRes = await fetch(`${BASE_URL}/notifications/read-all`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const markAllData = await markAllRes.json();
    assert(markAllRes.status === 200 && markAllData.success, 'User marks all notifications as read (HTTP 200)');

    // Check unread count is now 0
    const finalUnreadRes = await fetch(`${BASE_URL}/notifications/unread-count`, {
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    const finalUnreadData = await finalUnreadRes.json();
    assert(finalUnreadData.unreadCount === 0, 'Unread count reflects 0 after mark-all-read');

    // -------------------------------------------------------------
    // Test 13: Delete Notification
    // -------------------------------------------------------------
    const deleteRes = await fetch(`${BASE_URL}/notifications/${targetNotif._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(deleteRes.status === 200, 'User deletes own notification (HTTP 200)');

    // Verify deleted notification no longer exists
    const checkDeletedRes = await fetch(`${BASE_URL}/notifications/${targetNotif._id}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${tokenBuyer1}` },
    });
    assert(checkDeletedRes.status === 404, 'Deleted notification returns HTTP 404');

    // -------------------------------------------------------------
    // Test 14: Pagination Verification
    // -------------------------------------------------------------
    const pageRes = await fetch(`${BASE_URL}/notifications?page=1&limit=2`, {
      headers: { Authorization: `Bearer ${tokenSellerA}` },
    });
    const pageData = await pageRes.json();
    assert(pageRes.status === 200, 'Pagination endpoint returns HTTP 200');
    assert(pageData.notifications?.length <= 2, 'Limit parameter strictly honored');
    assert(typeof pageData.pagination?.total === 'number', 'Pagination metadata includes total count');

  } catch (err) {
    console.error('Fatal test exception:', err);
    failed++;
  }

  console.log('\n========================================');
  console.log(`PHASE 9 TEST SUMMARY: ${passed} PASSED | ${failed} FAILED`);
  console.log('========================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
