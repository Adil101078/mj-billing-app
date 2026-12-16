import mongoose, { Schema, Document } from "mongoose";

export interface ISmartConnectDevice extends Document {
  deviceId: string;
  createdAt: Date;
  updatedAt: Date;
}

const SmartConnectDeviceSchema: Schema = new Schema(
  {
    deviceId: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
  },
  {
    timestamps: true,
    collection: "smart-connect-devices",
  }
);

export default mongoose.model<ISmartConnectDevice>("SmartConnectDevice", SmartConnectDeviceSchema);
