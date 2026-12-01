const Auction = require('../models/Auction');
const Bid = require('../models/Bid');
const Transaction = require('../models/Transaction');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('./notificationTypes');

/**
 * Resolves winning bidder & bids state when an auction ends
 */
const resolveAuctionBidsOnEnd = async (auction) => {
  try {
    if (!auction) return;

    // Check existing transaction guard
    let existingTxn = await Transaction.findOne({ auction: auction._id });

    // Highest bid on auction
    const highestBid = await Bid.findOne({ auction: auction._id }).sort({ amount: -1 });

    if (highestBid && (auction.reservePrice === 0 || highestBid.amount >= auction.reservePrice)) {
      const isAlreadyResolved = auction.winner && highestBid.status === 'WON' && existingTxn;

      auction.winner = highestBid.bidder;
      auction.winningAmount = highestBid.amount;
      highestBid.status = 'WON';
      await highestBid.save();

      // Mark all other bids as LOST
      await Bid.updateMany(
        { auction: auction._id, _id: { $ne: highestBid._id } },
        { $set: { status: 'LOST' } }
      );

      // Create Transaction record if not already created (Duplicate Protection Guard)
      if (!existingTxn && auction.product && auction.seller && highestBid.bidder) {
        const year = new Date().getFullYear();
        const randomSuffix = Math.floor(100000 + Math.random() * 900000);
        existingTxn = await Transaction.create({
          transactionId: `TXN-${year}-${randomSuffix}`,
          auction: auction._id,
          product: auction.product,
          seller: auction.seller,
          buyer: highestBid.bidder,
          winningBid: highestBid._id,
          amount: highestBid.amount,
          transactionStatus: 'COMPLETED',
        });
      }

      // Notify Winner & Seller only if this is initial resolution
      if (!isAlreadyResolved) {
        await createNotification({
          recipient: highestBid.bidder,
          type: NOTIFICATION_TYPES.AUCTION_WON,
          title: 'Auction Won!',
          message: `Congratulations! You won the auction for "${auction.title}" with a bid of ₹${highestBid.amount.toLocaleString('en-IN')}.`,
          referenceType: REFERENCE_TYPES.AUCTION,
          referenceId: auction._id,
        });

        await createNotification({
          recipient: auction.seller,
          type: NOTIFICATION_TYPES.AUCTION_ENDED,
          title: 'Auction Ended with Winner',
          message: `Your auction "${auction.title}" concluded with winning bid ₹${highestBid.amount.toLocaleString('en-IN')}.`,
          referenceType: REFERENCE_TYPES.AUCTION,
          referenceId: auction._id,
        });
      }
    } else {
      // No bids or reserve price not met
      await Bid.updateMany({ auction: auction._id }, { $set: { status: 'LOST' } });

      if (auction.status !== 'ENDED') {
        await createNotification({
          recipient: auction.seller,
          type: NOTIFICATION_TYPES.AUCTION_ENDED,
          title: 'Auction Ended',
          message: `Your auction "${auction.title}" has ended without meeting reserve or receiving valid bids.`,
          referenceType: REFERENCE_TYPES.AUCTION,
          referenceId: auction._id,
        });
      }
    }

    auction.status = 'ENDED';
    await auction.save();
  } catch (error) {
    console.error('Error resolving auction bids on end:', error);
  }
};

/**
 * Real-time status calculator and synchronizer for auctions
 */
const syncAuctionStatus = async (auction, persist = true) => {
  if (!auction || auction.status === 'CANCELLED' || auction.status === 'ENDED' || auction.manualEnded) return auction;

  const now = new Date();
  const start = new Date(auction.startDate);
  const end = new Date(auction.endDate);

  let newStatus = auction.status;

  if (auction.isPublished) {
    if (now < start) {
      newStatus = 'SCHEDULED';
    } else if (now >= start && now < end) {
      newStatus = 'LIVE';
    } else if (now >= end) {
      newStatus = 'ENDED';
    }
  }

  const txnExists = newStatus === 'ENDED' ? await Transaction.findOne({ auction: auction._id }) : true;
  const needsResolution = newStatus === 'ENDED' && (!auction.winner || !txnExists) && auction.bidCount > 0;

  if (newStatus !== auction.status || needsResolution) {
    auction.status = newStatus;
    if (persist) {
      await auction.save();
      if (newStatus === 'ENDED') {
        await resolveAuctionBidsOnEnd(auction);
      }
    }
  }

  return auction;
};

const syncMultipleAuctions = async (auctions, persist = true) => {
  return Promise.all(auctions.map((a) => syncAuctionStatus(a, persist)));
};

/**
 * Background auto-resolver for all expired auctions
 */
const checkAndResolveExpiredAuctions = async () => {
  try {
    const now = new Date();
    const expiredAuctions = await Auction.find({
      isPublished: true,
      status: { $ne: 'CANCELLED' },
      manualEnded: { $ne: true },
      endDate: { $lte: now },
    });

    for (let auction of expiredAuctions) {
      const txnExists = await Transaction.findOne({ auction: auction._id });
      const isEnded = auction.status === 'ENDED';
      const hasWinner = Boolean(auction.winner);

      // Resolve if not marked ended OR if winning bid exists without transaction/winner
      if (!isEnded || (!txnExists && auction.highestBidAmount >= (auction.reservePrice || 0) && auction.bidCount > 0)) {
        await resolveAuctionBidsOnEnd(auction);
      }
    }
  } catch (error) {
    console.error('Error checking and resolving expired auctions:', error);
  }
};

module.exports = {
  syncAuctionStatus,
  syncMultipleAuctions,
  resolveAuctionBidsOnEnd,
  checkAndResolveExpiredAuctions,
};
